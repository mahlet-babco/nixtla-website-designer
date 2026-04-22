import type { APIRequestContext } from "@playwright/test";

const TEST_EMAIL = process.env.E2E_TEST_EMAIL ?? "testdev@nixtla.io";
const TEST_PASSWORD = process.env.E2E_TEST_PASSWORD;

function getSupabaseConfig(): { url: string; anonKey: string } {
  const url = process.env.E2E_SUPABASE_URL;
  const anonKey = process.env.E2E_SUPABASE_ANON_KEY;
  if (!url) throw new Error("E2E_SUPABASE_URL environment variable is required");
  if (!anonKey) throw new Error("E2E_SUPABASE_ANON_KEY environment variable is required");
  return { url, anonKey };
}

export interface AuthSession {
  accessToken: string;
  /** Numeric user ID (string form) */
  userId: string;
  teamId: string;
  email: string;
}

/**
 * Signs in the test user via Supabase email/password auth.
 * Returns a JWT access token that can be used as Bearer token in API calls.
 * This enables fully self-contained E2E tests that create their own session.
 */
export async function signInTestUser(
  request: APIRequestContext
): Promise<AuthSession> {
  if (!TEST_PASSWORD) {
    throw new Error("E2E_TEST_PASSWORD env var is required for authenticated E2E tests");
  }
  const { url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY } = getSupabaseConfig();
  const res = await request.post(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
      },
      data: { email: TEST_EMAIL, password: TEST_PASSWORD },
    }
  );

  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Supabase sign-in failed: ${res.status()} ${body}`);
  }

  const data = await res.json();
  if (!data.access_token) {
    throw new Error(
      `No access_token in Supabase response: ${JSON.stringify(data)}`
    );
  }

  return {
    accessToken: data.access_token,
    userId: process.env.E2E_TEST_USER_ID ?? "247177",
    teamId: process.env.E2E_TEST_TEAM_ID ?? "246590",
    email: TEST_EMAIL,
  };
}

/**
 * Signs out (revokes token) — call in afterAll cleanup.
 * Best-effort: does not throw if logout fails.
 */
export async function signOutTestUser(
  request: APIRequestContext,
  accessToken: string
): Promise<void> {
  try {
    const { url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY } = getSupabaseConfig();
    await request.post(`${SUPABASE_URL}/auth/v1/logout`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: SUPABASE_ANON_KEY,
      },
    });
  } catch {
    // Best-effort logout — don't fail tests if this fails
  }
}
