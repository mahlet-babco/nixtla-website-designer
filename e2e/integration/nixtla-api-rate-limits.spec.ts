import { test, expect } from "@playwright/test";

/**
 * Integration tests: Nixtla API rate limiting end-to-end.
 *
 * These tests verify that rate limits configured via the web admin API
 * are enforced by the actual Nixtla forecasting API (api.nixtla.io).
 *
 * Required environment variables (all tests skip if any are missing):
 *   E2E_NIXTLA_API_KEY — a test API key for api.nixtla.io
 *   E2E_ADMIN_TOKEN    — admin JWT to change limits via the web app
 *   E2E_TEST_USER_ID   — numeric user ID whose limits to change
 *
 * IMPORTANT: These tests mutate rate limits for the test user. The afterAll
 * hook always restores safe defaults, even if tests fail.
 */

/* ------------------------------------------------------------------ */
/*  Credentials & constants                                            */
/* ------------------------------------------------------------------ */

const NIXTLA_API_KEY = process.env.E2E_NIXTLA_API_KEY;
const ADMIN_TOKEN = process.env.E2E_ADMIN_TOKEN;
const TEST_USER_ID = process.env.E2E_TEST_USER_ID;
const SKIP_REASON =
  "requires E2E_NIXTLA_API_KEY, E2E_ADMIN_TOKEN, and E2E_TEST_USER_ID";
const hasAllCreds = !!(NIXTLA_API_KEY && ADMIN_TOKEN && TEST_USER_ID);

const BASE_PORT = process.env.E2E_PORT || "3000";
const BASE_URL = `http://localhost:${BASE_PORT}`;

const NIXTLA_API_BASE_URL =
  process.env.E2E_NIXTLA_API_BASE_URL ??
  "https://nixtla-dev--timegpt-middleware.modal.run";

/** Safe defaults restored after all tests */
const RESTORE_LIMIT_MONTH = 1000;
const RESTORE_LIMIT_MINUTE = 100;

/* ------------------------------------------------------------------ */
/*  Helper: make a minimal forecast call to api.nixtla.io             */
/* ------------------------------------------------------------------ */

async function makeForecastCall(apiKey: string): Promise<Response> {
  return fetch(`${NIXTLA_API_BASE_URL}/v2/forecast`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "timegpt-1",
      df: [
        { unique_id: "ts1", ds: "2020-01-01", y: 1 },
        { unique_id: "ts1", ds: "2020-01-02", y: 2 },
        { unique_id: "ts1", ds: "2020-01-03", y: 3 },
        { unique_id: "ts1", ds: "2020-01-04", y: 4 },
        { unique_id: "ts1", ds: "2020-01-05", y: 5 },
      ],
      freq: "D",
      h: 1,
    }),
  });
}

/* ------------------------------------------------------------------ */
/*  Helper: set rate limit via admin API                               */
/* ------------------------------------------------------------------ */

async function setRateLimit(
  adminToken: string,
  userId: string,
  rateLimitMonth: number,
  rateLimitMinute: number
): Promise<Response> {
  return fetch(`${BASE_URL}/api/admin/users/${userId}/rate-limits`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ rateLimitMonth, rateLimitMinute }),
  });
}

/* ------------------------------------------------------------------ */
/*  Helper: create a rate limit override via admin API                 */
/* ------------------------------------------------------------------ */

async function createOverride(
  adminToken: string,
  userId: string,
  temporaryLimit: number,
  revertLimit: number,
  expiresAt: string
): Promise<Response> {
  return fetch(`${BASE_URL}/api/admin/users/${userId}/rate-limits/overrides`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ temporaryLimit, revertLimit, expiresAt }),
  });
}

/* ------------------------------------------------------------------ */
/*  Helper: list overrides via admin API                               */
/* ------------------------------------------------------------------ */

async function listOverrides(
  adminToken: string,
  userId: string
): Promise<Response> {
  return fetch(`${BASE_URL}/api/admin/users/${userId}/rate-limits/overrides`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
}

/* ------------------------------------------------------------------ */
/*  Helper: delete override via admin API                              */
/* ------------------------------------------------------------------ */

async function deleteOverride(
  adminToken: string,
  userId: string,
  overrideId: string | number
): Promise<Response> {
  return fetch(
    `${BASE_URL}/api/admin/users/${userId}/rate-limits/overrides?overrideId=${overrideId}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    }
  );
}

/* ------------------------------------------------------------------ */
/*  Integration test suite — serial execution (order matters)         */
/* ------------------------------------------------------------------ */

test.describe.serial("Nixtla API rate limit enforcement — integration", () => {
  // Dev API:  https://nixtla-dev--timegpt-middleware.modal.run
  // Prod API: https://api.nixtla.io
  // Controlled via E2E_NIXTLA_API_BASE_URL env var (defaults to dev)
  /**
   * Always restore rate limits after all tests, even if tests fail.
   * This prevents test pollution affecting subsequent runs.
   */
  test.afterAll(async () => {
    if (!hasAllCreds) return;
    await setRateLimit(
      ADMIN_TOKEN!,
      TEST_USER_ID!,
      RESTORE_LIMIT_MONTH,
      RESTORE_LIMIT_MINUTE
    );
  });

  /* 1. Monthly limit = 0 → API should block with 429 */
  test("set monthly limit to 0 → API call returns 429", async () => {
    test.skip(!hasAllCreds, SKIP_REASON);

    const setRes = await setRateLimit(ADMIN_TOKEN!, TEST_USER_ID!, 0, 100);
    expect(setRes.status).toBe(200);

    const apiRes = await makeForecastCall(NIXTLA_API_KEY!);
    expect(apiRes.status).toBe(429);
  }, 30_000);

  /* 2. Monthly limit = 100 → API call should succeed */
  test("increase monthly limit to 100 → API call succeeds", async () => {
    test.skip(!hasAllCreds, SKIP_REASON);

    const setRes = await setRateLimit(ADMIN_TOKEN!, TEST_USER_ID!, 100, 100);
    expect(setRes.status).toBe(200);

    const apiRes = await makeForecastCall(NIXTLA_API_KEY!);
    // Should NOT be rate-limited
    expect(apiRes.status).not.toBe(429);
  }, 30_000);

  /* 3. Monthly limit = 2 → 3rd call should return 429 */
  test("set monthly limit to 2 → 3rd call returns 429", async () => {
    test.skip(!hasAllCreds, SKIP_REASON);

    // Reset to high limit first to avoid stale usage counts from prior tests
    await setRateLimit(ADMIN_TOKEN!, TEST_USER_ID!, 1000, 1000);
    await new Promise(r => setTimeout(r, 500)); // brief pause
    const setRes = await setRateLimit(ADMIN_TOKEN!, TEST_USER_ID!, 2, 1000);
    expect(setRes.status).toBe(200);

    const firstCall = await makeForecastCall(NIXTLA_API_KEY!);
    expect(firstCall.status).toBe(200);

    const secondCall = await makeForecastCall(NIXTLA_API_KEY!);
    expect(secondCall.status).toBe(200);

    const thirdCall = await makeForecastCall(NIXTLA_API_KEY!);
    expect(thirdCall.status).toBe(429);
  }, 60_000);

  /* 4. Rate limit override: apply temporary 0 limit, verify 429, then cancel */
  test("rate limit override: apply temporary 0 limit then cancel", async () => {
    test.skip(!hasAllCreds, SKIP_REASON);

    // Restore to working limit first (tests 1-3 may have exhausted it)
    await setRateLimit(ADMIN_TOKEN!, TEST_USER_ID!, 1000, 100);

    // Create override that sets limit to 0
    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
    const createRes = await createOverride(
      ADMIN_TOKEN!,
      TEST_USER_ID!,
      0,
      1000,
      expiresAt
    );
    expect(createRes.status).toBe(200);

    // Verify API call is now blocked
    const blockedCall = await makeForecastCall(NIXTLA_API_KEY!);
    expect(blockedCall.status).toBe(429);

    // Find and cancel the override
    const listRes = await listOverrides(ADMIN_TOKEN!, TEST_USER_ID!);
    expect(listRes.status).toBe(200);

    const listBody = await listRes.json();
    const override = listBody.overrides?.[0];
    expect(override).toBeDefined();

    const deleteRes = await deleteOverride(
      ADMIN_TOKEN!,
      TEST_USER_ID!,
      override.id
    );
    expect(deleteRes.status).toBe(200);

    const deleteBody = await deleteRes.json();
    expect(deleteBody).toHaveProperty("success", true);

    // After cancellation, API call should succeed again
    const restoredCall = await makeForecastCall(NIXTLA_API_KEY!);
    expect(restoredCall.status).toBe(200);
  }, 60_000);
});
