import fs from "fs";
import path from "path";
import { createPreviewToken } from "../src/shared/lib/preview-token";

const STORAGE_STATE = path.join(__dirname, ".auth/storage-state.json");
const USER_STATE = path.join(__dirname, ".auth/user-state.json");
const ADMIN_STATE = path.join(__dirname, ".auth/admin-state.json");

const PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD || "ci-test-preview-password";
const PORT = process.env.E2E_PORT ?? "3000";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

const E2E_USER_EMAIL = process.env.E2E_USER_EMAIL || "tester@nofromnixtla.com";
// No hardcoded fallback — if the env var is missing, signIn() will be called
// with an empty password and Supabase will reject it, returning null gracefully.
const E2E_USER_PASSWORD = process.env.E2E_USER_PASSWORD ?? "";
const E2E_ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "tester@nixtla.io";
const E2E_ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "";

/** Extract project ref from Supabase URL: https://xxxxx.supabase.co → "xxxxx" */
function getProjectRef(supabaseUrl: string): string {
  const match = supabaseUrl.match(/https?:\/\/([^.]+)\.supabase\.co/);
  return match?.[1] ?? "local";
}

/** Sign in with email/password via Supabase REST API, return session or null. */
async function signIn(
  email: string,
  password: string
): Promise<Record<string, unknown> | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn(
      "⚠ E2E auth: SUPABASE env vars not set — skipping authenticated setup"
    );
    return null;
  }

  try {
    const res = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ email, password }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.warn(`⚠ E2E auth: sign-in failed for ${email}: ${err}`);
      return null;
    }

    return res.json();
  } catch (err) {
    console.warn(`⚠ E2E auth: network error signing in ${email}:`, err);
    return null;
  }
}

type Cookie = {
  name: string;
  value: string;
  domain: string;
  path: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite: "Lax" | "Strict" | "None";
  expires: number;
};

type StorageState = {
  cookies: Cookie[];
  origins: Array<{ origin: string; localStorage: Array<{ name: string; value: string }> }>;
};

/**
 * Build a Playwright storageState that:
 * - always includes the preview-auth cookie and cookie_consent localStorage entry
 * - when a session is provided, injects it into both localStorage (for client-side
 *   AuthGate/AdminGate) and a cookie (for server-side extractToken in server.ts)
 */
function buildStorageState(
  session: Record<string, unknown> | null,
  origin: string,
  projectRef: string
): StorageState {
  const state: StorageState = {
    cookies: [
      {
        name: "nixtla-preview-auth",
        value: createPreviewToken(PREVIEW_PASSWORD),
        domain: "localhost",
        path: "/",
        httpOnly: false,
        secure: false,
        sameSite: "Lax",
        expires: -1,
      },
    ],
    origins: [
      {
        origin,
        localStorage: [{ name: "cookie_consent", value: "accepted" }],
      },
    ],
  };

  if (!session) return state;

  const sessionJson = JSON.stringify(session);
  const authKey = `sb-${projectRef}-auth-token`;

  // Client-side: supabase.auth.getSession() reads from localStorage
  state.origins[0].localStorage.push({ name: authKey, value: sessionJson });

  // Server-side: extractToken() in server.ts reads from sb-*-auth-token cookie
  state.cookies.push({
    name: authKey,
    value: sessionJson,
    domain: "localhost",
    path: "/",
    httpOnly: false,
    secure: false,
    sameSite: "Lax",
    expires: -1,
  });

  return state;
}

/**
 * Playwright global setup.
 *
 * Produces three storage-state files:
 *   .auth/storage-state.json — unauthenticated (preview-auth + cookie_consent only)
 *   .auth/user-state.json    — signed in as tester@nofromnixtla.com (regular user)
 *   .auth/admin-state.json   — signed in as tester@nixtla.io (@nixtla.io admin)
 *
 * Requires env vars:
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   E2E_USER_EMAIL, E2E_USER_PASSWORD (required for authenticated user state)
 *   E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD (required for authenticated admin state)
 *   If passwords are omitted, signIn() gracefully returns null and the
 *   corresponding state file will contain only the unauthenticated state.
 */
export default async function globalSetup() {
  const origin = `http://localhost:${PORT}`;
  const projectRef = getProjectRef(SUPABASE_URL);

  const dir = path.dirname(STORAGE_STATE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // Unauthenticated state (used by most tests — same as before)
  const unauthState = buildStorageState(null, origin, projectRef);
  fs.writeFileSync(STORAGE_STATE, JSON.stringify(unauthState, null, 2));

  // Regular user state
  const userSession = await signIn(E2E_USER_EMAIL, E2E_USER_PASSWORD);
  const userState = buildStorageState(userSession, origin, projectRef);
  fs.writeFileSync(USER_STATE, JSON.stringify(userState, null, 2));
  if (userSession) console.log(`✓ E2E auth: signed in as ${E2E_USER_EMAIL}`);

  // Admin user state
  const adminSession = await signIn(E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD);
  const adminState = buildStorageState(adminSession, origin, projectRef);
  fs.writeFileSync(ADMIN_STATE, JSON.stringify(adminState, null, 2));
  if (adminSession) console.log(`✓ E2E auth: signed in as ${E2E_ADMIN_EMAIL}`);
}
