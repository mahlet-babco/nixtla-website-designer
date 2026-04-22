import { NextResponse } from "next/server";
import { requireAdmin, isAdminError } from "@/shared/lib/admin-auth";
import { validateNumericId } from "@/shared/lib/validation";

/** Event categories for filtering */
const ACTIVITY_EVENTS = [
  "page_view",
  "cta_click",
  "nav_link_clicked",
  "footer_link_clicked",
  "social_link_clicked",
  "blog_post_clicked",
  "blog_filter_clicked",
  "blog_search",
  "code_copied",
  "video_opened",
  "video_closed",
  "carousel_navigated",
  "theme_toggled",
  "form_submitted",
  "session_start",
];

const AUTH_EVENTS = [
  "login_success",
  "signup",
  "logout",
  "otp_requested",
  "otp_verified",
  "otp_failed",
  "oauth_started",
  "identify",
];

const ERROR_EVENTS = ["client_error", "runtime_error", "page_not_found"];

const ADMIN_EVENTS = [
  "admin.key_created",
  "admin.key_updated",
  "admin.key_deleted",
  "admin.rate_limit_changed",
  "admin.override_scheduled",
  "admin.stripe_customer_deleted",
];

/** Set of admin event names for fast O(1) lookup when deriving `source` */
const ADMIN_EVENTS_SET = new Set(ADMIN_EVENTS);

const VALID_FILTER_TYPES = ["all", "activity", "auth", "errors", "admin"] as const;
type FilterType = (typeof VALID_FILTER_TYPES)[number];

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const { id: userId } = await params;
    const idError = validateNumericId(userId, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") || "50"))
    );

    // Validate the `type` filter. An unrecognised value returns 400 instead of
    // silently returning an empty result set.
    const rawType = searchParams.get("type") || "all";
    if (!VALID_FILTER_TYPES.includes(rawType as FilterType)) {
      return NextResponse.json(
        {
          error: `Invalid type "${rawType}". Must be one of: ${VALID_FILTER_TYPES.join(", ")}`,
        },
        { status: 400 }
      );
    }
    const type = rawType as FilterType;

    const offset = (page - 1) * limit;

    const { client } = auth;

    // Verify user exists. public.users.id is the Supabase auth UUID.
    const { data: userData, error: userError } = await client
      .from("users")
      .select("id")
      .eq("id", userId)
      .single();

    if (userError || !userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // public.users.id is the auth UUID stored in logs.user_id and in
    // properties->>target_user_id for admin audit events.
    const authUserId = userId.toString();

    // Build event type filter
    let eventFilter: string[] | null = null;
    if (type === "activity") eventFilter = ACTIVITY_EVENTS;
    else if (type === "auth") eventFilter = AUTH_EVENTS;
    else if (type === "errors") eventFilter = ERROR_EVENTS;
    else if (type === "admin") eventFilter = ADMIN_EVENTS;

    // All events store details in the `properties` JSONB column.
    // Admin audit events store the affected user's auth UUID in
    // properties->>target_user_id (not in user_id).
    // Regular events store details in `properties` and use user_id.

    let query = (client as any)
      .from("logs")
      .select("id, created_at, event, properties, page_url", {
        count: "exact",
      });

    if (type === "admin") {
      // Scope admin audit events to those that reference the target user.
      // Admin events have NULL user_id; the affected user UUID is stored in
      // properties->>'target_user_id'.
      query = query
        .in("event", ADMIN_EVENTS)
        .filter("properties->>target_user_id", "eq", authUserId);
    } else if (type === "all") {
      // Regular events use user_id; admin audit events have NULL user_id and
      // store the target user in properties->>'target_user_id'. Use OR to include both.
      query = query.or(
        `user_id.eq.${authUserId},properties->>target_user_id.eq.${authUserId}`
      );
    } else {
      query = query.eq("user_id", authUserId);
      if (eventFilter) {
        query = query.in("event", eventFilter);
      }
    }

    query = query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: appLogs, count, error: logsError } = await query;

    if (logsError) {
      console.error("Logs query error:", logsError);
      return NextResponse.json(
        { error: "Failed to fetch logs" },
        { status: 500 }
      );
    }

    const logs = (appLogs || []).map(
      (log: {
        id: number;
        created_at: string;
        event: string;
        properties: Record<string, unknown> | null;
        page_url: string | null;
      }) => ({
        id: String(log.id),
        created_at: log.created_at,
        event: log.event,
        properties: log.properties,
        page_url: log.page_url,
        // Derive source from the event name: admin audit events use "admin",
        // all other events originate from the app and use "app".
        source: ADMIN_EVENTS_SET.has(log.event) ? "admin" : "app",
      })
    );

    return NextResponse.json({
      logs,
      total: count || 0,
      page,
      limit,
    });
  } catch (error) {
    console.error("Admin logs error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
