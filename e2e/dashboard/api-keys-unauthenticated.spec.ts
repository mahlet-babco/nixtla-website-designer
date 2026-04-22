import { test, expect } from "@playwright/test";

/**
 * API key endpoint protection tests — unauthenticated requests.
 *
 * All /api/keys endpoints require a valid Supabase JWT Bearer token.
 * Without one, the route handlers return 401 with a JSON error body.
 * These tests run unconditionally (no credentials needed).
 */

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const INVALID_TOKEN = "Bearer invalid.token.value";

/* ------------------------------------------------------------------ */
/*  1. POST /api/keys — create API key                                */
/* ------------------------------------------------------------------ */

test("POST /api/keys returns 401 without auth", async ({ request }) => {
  const res = await request.post("/api/keys", {
    data: { teamId: "test-team", name: "test-key" },
  });
  expect(res.status()).toBe(401);
  const contentType = res.headers()["content-type"] ?? "";
  expect(contentType).toContain("application/json");
  const body = await res.json();
  expect(body).toHaveProperty("error", "Authentication required");
});

test("POST /api/keys denies access with invalid Bearer token", async ({ request }) => {
  const res = await request.post("/api/keys", {
    headers: { Authorization: INVALID_TOKEN },
    data: { teamId: "test-team", name: "test-key" },
  });
  // Security assertion: invalid token must NEVER grant access (2xx).
  // • With Supabase credentials configured: returns 401 (token rejected)
  // • Without Supabase service key (CI without secrets): returns 500 (can't validate)
  // Both cases correctly deny access — the critical property is status ≥ 400.
  const status = res.status();
  expect(
    status,
    `Invalid Bearer token must not grant access. Expected ≥400, got ${status}`
  ).toBeGreaterThanOrEqual(400);
});

/* ------------------------------------------------------------------ */
/*  2. DELETE /api/keys/[id] — deactivate API key                    */
/* ------------------------------------------------------------------ */

test("DELETE /api/keys/1 returns 401 without auth", async ({ request }) => {
  const res = await request.delete("/api/keys/1");
  expect(res.status()).toBe(401);
  const contentType = res.headers()["content-type"] ?? "";
  expect(contentType).toContain("application/json");
  const body = await res.json();
  expect(body).toHaveProperty("error", "Authentication required");
});

/* ------------------------------------------------------------------ */
/*  3. PATCH /api/keys/[id] — update API key                         */
/* ------------------------------------------------------------------ */

test("PATCH /api/keys/1 returns 401 without auth", async ({ request }) => {
  const res = await request.patch("/api/keys/1", {
    data: { name: "new-name" },
  });
  expect(res.status()).toBe(401);
  const contentType = res.headers()["content-type"] ?? "";
  expect(contentType).toContain("application/json");
  const body = await res.json();
  expect(body).toHaveProperty("error", "Authentication required");
});
