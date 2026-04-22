import { NextResponse } from "next/server";
import {
  getAuthenticatedClient,
  createServiceClient,
} from "@/shared/lib/supabase/server";

const ADMIN_DOMAIN = "@nixtla.io";

/**
 * Untyped Supabase client alias — centralises the `any` cast to one place
 * until we generate typed Supabase helpers from the DB schema.
 */
 
type UntypedDb = any;

interface AdminAuth {
  user: { id: string; email: string };
  client: UntypedDb;
}

/**
 * Authenticate the request and verify the caller is a Nixtla admin.
 * Returns the authenticated user info and a supabase service client,
 * or a 403 NextResponse if unauthorized.
 */
export async function requireAdmin(
  request: Request
): Promise<AdminAuth | NextResponse> {
  const auth = await getAuthenticatedClient(request);
  if (!auth || !auth.user.email?.endsWith(ADMIN_DOMAIN)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return {
    user: { id: auth.user.id, email: auth.user.email },
    client: createServiceClient(),
  };
}

/** Type guard: returns true when requireAdmin returned a forbidden response. */
export function isAdminError(
  result: AdminAuth | NextResponse
): result is NextResponse {
  return !("user" in result);
}

/**
 * Write an audit entry to the `logs` table.
 * Fire-and-forget — failures are logged to console but never block the caller.
 */
export async function auditLog(params: {
  admin_email: string;
  action: string;
  target_user_id?: string;
  details?: Record<string, unknown>;
}) {
  try {
    const client: UntypedDb = createServiceClient();
    await client.from("logs").insert({
      event: `admin.${params.action}`,
      properties: {
        admin_email: params.admin_email,
        target_user_id: params.target_user_id,
        ...params.details,
      },
    });
  } catch (err) {
    console.error("Audit log write failed:", err);
  }
}
