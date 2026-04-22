import { NextResponse } from "next/server";
import { createServiceClient } from "@/shared/lib/supabase/server";
import { validateLogInput } from "@/shared/lib/validation";
import type { TablesInsert } from "@/shared/lib/supabase/types";

/**
 * POST /api/logs
 *
 * Public analytics ingestion endpoint used by the browser-side `track()` helper.
 * Accepts unauthenticated requests because anonymous visitors also fire events.
 *
 * Security layers (in order of effectiveness):
 *  1. IP-based rate limiting enforced by middleware (`proxy.ts`) — 30 req/min.
 *     This runs before the route handler and cannot be bypassed via HTTP headers.
 *  2. Input validation and size caps — prevents oversized or malformed payloads.
 *
 * Note: Origin/Referer header checks were intentionally removed. They are
 * trivially spoofable by any non-browser HTTP client (curl, scripts, etc.) and
 * therefore provide no meaningful security guarantee. Rate limiting at the
 * middleware layer is the correct enforcement point for this endpoint.
 */
export async function POST(request: Request) {
  try {
    // Read raw text first so we can enforce a size limit on the actual body,
    // not just the Content-Length header (which is optional and can be omitted).
    const text = await request.text();
    if (text.length > 10240) {
      return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    }

    const body = JSON.parse(text);
    const { event, properties, page_url, referrer, user_id, anonymous_id } =
      body;

    const validationError = validateLogInput(event, properties, page_url, referrer, user_id, anonymous_id);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    // Sanitize: limit properties size to prevent payload abuse
    const safeProperties =
      properties && typeof properties === "object"
        ? JSON.stringify(properties).length <= 5000
          ? properties
          : {}
        : {};

    const client = createServiceClient();

    // Map each field to its own DB column (logs table has individual columns,
    // not a single `data` JSONB blob).
    const insertPayload: TablesInsert<"logs"> = {
      event,
      properties: safeProperties,
      ...(typeof page_url === "string" ? { page_url } : {}),
      ...(typeof referrer === "string" ? { referrer } : {}),
      ...(typeof user_id === "string" ? { user_id } : {}),
      ...(typeof anonymous_id === "string" ? { anonymous_id } : {}),
    };

    await client.from("logs").insert(insertPayload);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Logs insert error:", error);
    // Still return 200 — analytics failures should not surface to clients
    return NextResponse.json({ ok: true });
  }
}
