import { test, expect } from "@playwright/test";
import { signInTestUser } from "../helpers/auth";

/**
 * Admin rate limit management E2E tests.
 *
 * Two layers of tests:
 * 1. Always-run: endpoint auth protection (no credentials needed)
 * 2. Auth-required: actual rate limit CRUD
 *
 * Credentials are resolved in priority order:
 *   1. E2E_ADMIN_TOKEN env var (pre-existing JWT — legacy CI approach)
 *   2. Programmatic Supabase sign-in using testdev@nixtla.io credentials
 *      (self-contained — testdev@nixtla.io is @nixtla.io domain → admin access)
 *
 * The proxy (src/proxy.ts) blocks all /api/admin/* requests without a
 * Bearer token, returning 401 { error: "Unauthorized" } before route handlers run.
 */

/* ------------------------------------------------------------------ */
/*  Credentials                                                        */
/* ------------------------------------------------------------------ */

let ADMIN_TOKEN = process.env.E2E_ADMIN_TOKEN ?? "";
let TEST_USER_ID = process.env.E2E_TEST_USER_ID ?? "247177";

/* ------------------------------------------------------------------ */
/*  Setup: sign in if no pre-set token                                 */
/* ------------------------------------------------------------------ */

test.beforeAll(async ({ request }) => {
  if (!ADMIN_TOKEN) {
    try {
      const session = await signInTestUser(request);
      // Probe the admin API to verify the server-side Supabase client is configured.
      // Only PATCH exists — GET returns 405 which is < 500 but doesn't reflect Supabase health.
      // Use PATCH with a non-numeric ID so it reaches auth before failing on input validation.
      // Without a working Supabase anon key the route throws → 5xx; with it → 4xx (auth/validation).
      const probe = await request.patch(
        `/api/admin/users/probe-check/rate-limits`,
        {
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            "Content-Type": "application/json",
          },
          data: { rateLimitMonth: 1000, rateLimitMinute: 10 },
        }
      );
      if (probe.status() < 500) {
        ADMIN_TOKEN = session.accessToken;
        TEST_USER_ID = session.userId;
      } else {
        console.log(
          "[rate-limits] Server returned 5xx — Supabase not configured in this environment. Authenticated admin tests will be skipped."
        );
      }
    } catch {
      // Sign-in failed — authenticated tests will skip gracefully
    }
  }
});

/* ------------------------------------------------------------------ */
/*  Cleanup: restore safe limits after all tests                      */
/* ------------------------------------------------------------------ */

test.afterAll(async () => {
  if (!ADMIN_TOKEN || !TEST_USER_ID) return;
  await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"}/api/admin/users/${TEST_USER_ID}/rate-limits`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${ADMIN_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ rateLimitMonth: 10000, rateLimitMinute: 200 }),
    }
  ).catch(() => {});
});

/* ------------------------------------------------------------------ */
/*  1. Endpoint auth protection — always runs                         */
/* ------------------------------------------------------------------ */

test.describe("Admin rate limit API — auth protection (no credentials)", () => {
  test("PATCH /api/admin/users/123/rate-limits without auth → 401", async ({
    request,
  }) => {
    const res = await request.patch("/api/admin/users/123/rate-limits", {
      data: { rateLimitMonth: 1000, rateLimitMinute: 10 },
    });
    expect(res.status()).toBe(401);

    const contentType = res.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");

    const body = await res.json();
    expect(body).toHaveProperty("error", "Unauthorized");
  });

  test("GET /api/admin/users/123/rate-limits/overrides without auth → 401", async ({
    request,
  }) => {
    const res = await request.get(
      "/api/admin/users/123/rate-limits/overrides"
    );
    expect(res.status()).toBe(401);

    const contentType = res.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");

    const body = await res.json();
    expect(body).toHaveProperty("error", "Unauthorized");
  });

  test("POST /api/admin/users/123/rate-limits/overrides without auth → 401", async ({
    request,
  }) => {
    const res = await request.post(
      "/api/admin/users/123/rate-limits/overrides",
      {
        data: {
          temporaryLimit: 0,
          revertLimit: 1000,
          expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
        },
      }
    );
    expect(res.status()).toBe(401);

    const contentType = res.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");

    const body = await res.json();
    expect(body).toHaveProperty("error", "Unauthorized");
  });

  test("DELETE /api/admin/users/123/rate-limits/overrides?overrideId=1 without auth → 401", async ({
    request,
  }) => {
    const res = await request.delete(
      "/api/admin/users/123/rate-limits/overrides?overrideId=1"
    );
    expect(res.status()).toBe(401);

    const contentType = res.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");

    const body = await res.json();
    expect(body).toHaveProperty("error", "Unauthorized");
  });
});

/* ------------------------------------------------------------------ */
/*  2. Rate limit management — requires admin credentials             */
/* ------------------------------------------------------------------ */

test.describe("Admin rate limit management — authenticated", () => {
  const adminHeaders = () => ({
    Authorization: `Bearer ${ADMIN_TOKEN}`,
    "Content-Type": "application/json",
  });

  test("set rate limit to 5000/month and 100/minute → 200 with updated limits", async ({
    request,
  }) => {
    test.skip(!ADMIN_TOKEN, "no admin credentials available");

    const res = await request.patch(
      `/api/admin/users/${TEST_USER_ID}/rate-limits`,
      {
        headers: adminHeaders(),
        data: { rateLimitMonth: 5000, rateLimitMinute: 100 },
      }
    );
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body).toHaveProperty("success", true);
    expect(body).toHaveProperty("rateLimitMonth", 5000);
    expect(body).toHaveProperty("rateLimitMinute", 100);
  });

  test("set negative rate limits → 400 validation error", async ({
    request,
  }) => {
    test.skip(!ADMIN_TOKEN, "no admin credentials available");

    const res = await request.patch(
      `/api/admin/users/${TEST_USER_ID}/rate-limits`,
      {
        headers: adminHeaders(),
        data: { rateLimitMonth: -1, rateLimitMinute: -5 },
      }
    );
    expect(res.status()).toBe(400);
  });

  test("create a rate limit override → 200 success", async ({ request }) => {
    test.skip(!ADMIN_TOKEN, "no admin credentials available");

    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
    const res = await request.post(
      `/api/admin/users/${TEST_USER_ID}/rate-limits/overrides`,
      {
        headers: adminHeaders(),
        data: {
          temporaryLimit: 999,
          revertLimit: 5000,
          expiresAt,
        },
      }
    );
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body).toHaveProperty("success", true);
  });

  test("list overrides → response has overrides array", async ({ request }) => {
    test.skip(!ADMIN_TOKEN, "no admin credentials available");

    const res = await request.get(
      `/api/admin/users/${TEST_USER_ID}/rate-limits/overrides`,
      { headers: adminHeaders() }
    );
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body).toHaveProperty("overrides");
    expect(Array.isArray(body.overrides)).toBe(true);
  });

  test("cancel (delete) a rate limit override → 200 success", async ({
    request,
  }) => {
    test.skip(!ADMIN_TOKEN, "no admin credentials available");

    // First create an override to cancel
    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
    const createRes = await request.post(
      `/api/admin/users/${TEST_USER_ID}/rate-limits/overrides`,
      {
        headers: adminHeaders(),
        data: {
          temporaryLimit: 123,
          revertLimit: 5000,
          expiresAt,
        },
      }
    );
    expect(createRes.status()).toBe(200);

    // Get the override ID from the list
    const listRes = await request.get(
      `/api/admin/users/${TEST_USER_ID}/rate-limits/overrides`,
      { headers: adminHeaders() }
    );
    const listBody = await listRes.json();
    expect(
      listBody.overrides.length,
      "Expected at least one override to exist"
    ).toBeGreaterThan(0);
    const override = listBody.overrides[0];

    expect(
      override,
      "Expected at least one override to exist before attempting delete"
    ).toBeDefined();

    // Delete the override
    const deleteRes = await request.delete(
      `/api/admin/users/${TEST_USER_ID}/rate-limits/overrides?overrideId=${override.id}`,
      { headers: adminHeaders() }
    );
    expect(deleteRes.status()).toBe(200);

    const deleteBody = await deleteRes.json();
    expect(deleteBody).toHaveProperty("success", true);
  });
});
