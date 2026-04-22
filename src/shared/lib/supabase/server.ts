import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/lib/supabase/types";
import {
  reassembleAuthCookie,
  extractAccessToken,
} from "@/shared/lib/supabase/cookie-utils";

let _serviceClient: ReturnType<typeof createClient<Database>> | null = null;

export function createServiceClient() {
  if (_serviceClient) return _serviceClient;

  // Prefer SUPABASE_URL for the service client since it's paired with
  // SUPABASE_SERVICE_ROLE_KEY (they belong to the same project).
  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase server environment variables");
  }

  _serviceClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
  return _serviceClient;
}

/**
 * Extract the Supabase access token from the request's Authorization header
 * or auth cookie.
 */
async function extractToken(request: Request): Promise<string | null> {
  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  // Try to get token from cookies.
  // Uses the shared cookie-utils module which handles Supabase's chunked
  // cookie format (sb-<ref>-auth-token.0, .1, ...) and JSON-wrapped values.
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  const rawValue = reassembleAuthCookie(allCookies);
  if (!rawValue) return null;

  return extractAccessToken(rawValue);
}

/**
 * Build a Supabase client authenticated with the caller's JWT.
 * Always targets NEXT_PUBLIC_SUPABASE_URL (the current project).
 */
function buildAuthClient(token: string) {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY ||
    "";

  if (!supabaseUrl) return null;

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

/**
 * Verify the caller's identity by extracting their Supabase access token
 * from the Authorization header or auth cookie and calling getUser().
 *
 * Returns the authenticated User object, or null if unauthenticated.
 */
export async function getAuthenticatedUser(request: Request) {
  const token = await extractToken(request);
  if (!token) return null;

  const client = buildAuthClient(token);
  if (!client) return null;

  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) return null;
  return user;
}

/**
 * Returns an authenticated Supabase client AND the verified user.
 * Use this in API routes that need to perform DB operations on behalf
 * of the authenticated user (against the current project).
 */
export async function getAuthenticatedClient(request: Request) {
  const token = await extractToken(request);
  if (!token) return null;

  const client = buildAuthClient(token);
  if (!client) return null;

  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) return null;

  return { user, client };
}
