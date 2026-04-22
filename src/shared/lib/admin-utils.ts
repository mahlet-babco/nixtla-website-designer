import { supabase } from "@/shared/lib/supabase/client";

/**
 * Get the current session's access token for admin API calls.
 *
 * Uses getSession() (reads from local storage) rather than getUser()
 * (which makes a network round-trip to Supabase auth) because the token
 * is only used as a Bearer credential — the server re-validates it via
 * requireAdmin() → getAuthenticatedClient() → auth.getUser() on every request.
 */
export async function getAccessToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}
