import type { SupabaseClient } from "@supabase/supabase-js";

/** Initial monthly API-call allowance for new signups (temporary — first month only). */
export const DEFAULT_RATE_LIMIT_MONTH = 10_000;

/** After the first-month trial expires, monthly limit reverts to this value. */
export const DEFAULT_REVERT_LIMIT_MONTH = 0;

/** Initial per-minute API-call allowance for new signups. */
export const DEFAULT_RATE_LIMIT_MINUTE = 10_000;

export async function getUserByEmail(client: SupabaseClient, email: string) {
  const { data, error } = await client
    .from("users")
    .select("id, email, name, status, details")
    .eq("email", email)
    .single();

  if (error) {
    // PGRST116 = no rows found — not an actual error for our use case
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data;
}

export async function getUserIdByEmail(client: SupabaseClient, email: string) {
  const { data, error } = await client
    .from("users")
    .select("id")
    .eq("email", email)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data?.id ?? null;
}

export async function createUser(
  client: SupabaseClient,
  email: string,
  name?: string
) {
  const { data, error } = await client
    .from("users")
    .insert({ email, name: name ?? null })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createTeam(
  client: SupabaseClient,
  name: string,
  rateLimitMonth = DEFAULT_RATE_LIMIT_MONTH,
  rateLimitMinute = DEFAULT_RATE_LIMIT_MINUTE
) {
  const { data, error } = await client
    .from("teams")
    .insert({
      name,
      rate_limit_month: rateLimitMonth,
      rate_limit_minute: rateLimitMinute,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function addUserToTeam(
  client: SupabaseClient,
  userId: string,
  teamId: string,
  permissions: string = "admin"
) {
  const { data, error } = await client
    .from("users_teams")
    .insert({ user: userId, team: teamId, permissions })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getUserTeams(client: SupabaseClient, userId: string) {
  const { data, error } = await client
    .from("users_teams")
    .select("team, teams(*)")
    .eq("user", userId);

  if (error) throw error;
  return data;
}
