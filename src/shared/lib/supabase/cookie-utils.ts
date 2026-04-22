/**
 * Shared Supabase auth cookie utilities.
 *
 * Both the Edge middleware (proxy.ts) and the server-side helpers (server.ts)
 * need to locate and reassemble Supabase auth cookies.  This module provides
 * a single implementation so the chunk-reassembly algorithm is not duplicated.
 */

/**
 * Matches genuine Supabase auth cookie names: `sb-<ref>-auth-token` and
 * chunked variants like `sb-<ref>-auth-token.0`, `sb-<ref>-auth-token.1`.
 * Using a strict pattern prevents attackers from crafting an arbitrary cookie
 * whose name merely *contains* "auth-token" to bypass the auth gate.
 */
export const SUPABASE_AUTH_COOKIE_RE = /^sb-[a-z0-9]+-auth-token(?:\.\d+)?$/;

/** Matches only the base (non-chunked) auth cookie. */
const BASE_COOKIE_RE = /^sb-[a-z0-9]+-auth-token$/;

/** Matches numbered chunks and captures the index. */
const CHUNK_COOKIE_RE = /^(sb-[a-z0-9]+-auth-token)\.(\d+)$/;

/**
 * A minimal cookie shape accepted by the reassembly function.
 * Both `NextRequest.cookies.getAll()` and the Next.js `cookies()` store
 * return objects satisfying this interface.
 */
export interface SimpleCookie {
  name: string;
  value: string;
}

/**
 * Check whether any Supabase auth cookie is present in the cookie list.
 * This is a fast boolean check — no reassembly is performed.
 */
export function hasSupabaseAuthCookie(allCookies: SimpleCookie[]): boolean {
  return allCookies.some((c) => SUPABASE_AUTH_COOKIE_RE.test(c.name));
}

/**
 * Find and reassemble the Supabase auth cookie value from a list of cookies.
 *
 * Supabase splits large JWTs into numbered chunks:
 *   sb-<ref>-auth-token        (base — may hold the full value)
 *   sb-<ref>-auth-token.0, .1  (chunks for large tokens)
 *
 * When numbered chunks are present the full value is their concatenation in
 * index order.  When only a base cookie exists its value is returned as-is.
 * Returns `undefined` when no auth cookie is found at all.
 */
export function reassembleAuthCookie(
  allCookies: SimpleCookie[]
): string | undefined {
  // Group numbered chunks by their project ref prefix to avoid mixing
  // cookies from different Supabase projects that may share the browser.
  const chunksByBase = new Map<string, SimpleCookie[]>();
  for (const c of allCookies) {
    const m = c.name.match(CHUNK_COOKIE_RE);
    if (m) {
      const baseName = m[1]; // e.g. "sb-abcdef-auth-token"
      let arr = chunksByBase.get(baseName);
      if (!arr) {
        arr = [];
        chunksByBase.set(baseName, arr);
      }
      arr.push(c);
    }
  }

  if (chunksByBase.size > 0) {
    // Use the first project ref group (deterministic: Map insertion order).
    // Sort chunks within the group by index before concatenating.
    const [, chunks] = chunksByBase.entries().next().value as [string, SimpleCookie[]];
    chunks.sort((a, b) => {
      const aIdx = parseInt(a.name.match(CHUNK_COOKIE_RE)?.[2] ?? "0", 10);
      const bIdx = parseInt(b.name.match(CHUNK_COOKIE_RE)?.[2] ?? "0", 10);
      return aIdx - bIdx;
    });
    return chunks.map((c) => c.value).join("");
  }

  // Fall back to the base (non-chunked) cookie
  const baseCookie = allCookies.find((c) => BASE_COOKIE_RE.test(c.name));
  return baseCookie?.value;
}

/**
 * Extract the raw access token string from a reassembled cookie value.
 *
 * Supabase may store the value as:
 *   - A plain JWT string
 *   - A JSON array: `["access_token", "refresh_token"]`
 *   - A JSON object: `{ access_token: "..." }`
 *
 * Returns the access token string, or `null` if extraction fails.
 */
export function extractAccessToken(rawValue: string): string | null {
  try {
    const parsed = JSON.parse(rawValue);
    if (Array.isArray(parsed) && typeof parsed[0] === "string") {
      return parsed[0];
    }
    if (typeof parsed?.access_token === "string") {
      return parsed.access_token;
    }
  } catch {
    // Not JSON — treat as a raw JWT string
    return rawValue;
  }
  return null;
}
