import { test, expect } from "@playwright/test";
import { signInTestUser, signOutTestUser } from "../helpers/auth";

/**
 * Full E2E lifecycle test:
 * sign-in → create key → test against Nixtla API → change limits →
 * verify 429 → restore → verify 200 → cleanup
 *
 * Runs serially to ensure correct state transitions.
 * Credentials are obtained programmatically — no pre-set secrets needed in CI.
 */

const NIXTLA_API_BASE_URL =
  process.env.E2E_NIXTLA_API_BASE_URL ??
  "https://nixtla-dev--timegpt-middleware.modal.run";
const PORT = process.env.E2E_PORT ?? "3000";
const BASE_URL = `http://localhost:${PORT}`;

// Shared state across serial tests
let accessToken = "";
let userId = "";
let teamId = "";
let createdKeyId = "";
let createdKeyValue = "";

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

async function setRateLimit(
  token: string,
  uid: string,
  monthLimit: number,
  minuteLimit: number
): Promise<Response> {
  return fetch(`${BASE_URL}/api/admin/users/${uid}/rate-limits`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      rateLimitMonth: monthLimit,
      rateLimitMinute: minuteLimit,
    }),
  });
}

test.describe.serial(
  "Full E2E Lifecycle — sign in, create key, test API, manage limits",
  () => {
    // ── Setup: sign in ────────────────────────────────────────────────────
    test.beforeAll(async ({ request }) => {
      try {
        const session = await signInTestUser(request);
        if (!session.accessToken) return; // auth failed gracefully

        // Probe the web app to verify it can validate JWTs (Supabase anon key configured).
        // A misconfigured server (empty NEXT_PUBLIC_SUPABASE_ANON_KEY) throws → 5xx.
        // A properly configured server rejects the probe input gracefully → 4xx.
        const probe = await request.post("/api/keys", {
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            "Content-Type": "application/json",
          },
          data: { teamId: "probe", name: "probe" },
        });
        if (probe.status() >= 500) {
          console.log(
            "[lifecycle] Server returned 5xx — Supabase not configured in this environment. Lifecycle tests will be skipped."
          );
          return; // accessToken stays ""
        }

        accessToken = session.accessToken;
        userId = session.userId;
        teamId = session.teamId;
      } catch (err) {
        // Sign-in failed (e.g. no password in CI) — individual tests will skip
        console.warn(`[lifecycle] Sign-in failed: ${err}`);
      }
    });

    // ── Cleanup: restore limits + delete key + sign out ───────────────────
    test.afterAll(async ({ request }) => {
      // Restore rate limits to defaults
      if (accessToken && userId) {
        await setRateLimit(accessToken, userId, 10000, 200).catch(() => {});
      }
      // Delete the test key if created
      if (createdKeyId && accessToken) {
        await request
          .delete(`/api/keys/${createdKeyId}`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          })
          .catch(() => {});
      }
      // Sign out
      if (accessToken) {
        await signOutTestUser(request, accessToken);
      }
    });

    // ── 1. Verify authentication worked ──────────────────────────────────
    test("sign-in returns valid JWT and user belongs to team", () => {
      test.skip(!accessToken, "sign-in failed — no credentials available");

      expect(accessToken, "Expected non-empty access token from sign-in").toBeTruthy();
      expect(userId, "Expected user ID 247177").toBe("247177");
      expect(teamId, "Expected team ID 246590").toBe("246590");
    });

    // ── 2. Create API key ─────────────────────────────────────────────────
    test("creates a Nixtla API key for the test team", async ({ request }) => {
      test.skip(!accessToken, "sign-in failed — no credentials available");

      const res = await request.post("/api/keys", {
        headers: { Authorization: `Bearer ${accessToken}` },
        data: {
          teamId: Number(teamId),
          name: `e2e-lifecycle-${Date.now()}`,
          rateLimitMonth: 50,
          rateLimitMinute: 10,
        },
      });

      expect(
        res.status(),
        `Expected 200 from key creation, got ${res.status()}`
      ).toBe(200);
      const body = await res.json();

      expect(body.id, "Key should have an ID").toBeTruthy();
      expect(body.value, "Key value should start with nixak-").toMatch(
        /^nixak-[a-f0-9]{80}$/
      );
      expect(body.status).toBe("active");

      createdKeyId = String(body.id);
      createdKeyValue = body.value;
    });

    // ── 3. Test key against Nixtla API ───────────────────────────────────
    test(
      "created key is accepted by the Nixtla forecasting API",
      async () => {
        test.skip(
          !createdKeyValue,
          "Key not created in previous step"
        );

        const res = await makeForecastCall(createdKeyValue);
        expect(
          res.status,
          `Expected Nixtla API to accept new key (got ${res.status})`
        ).not.toBe(401);
        expect(
          res.status,
          `Expected Nixtla API to not rate-limit new key immediately (got ${res.status})`
        ).not.toBe(429);
      },
      30_000
    );

    // ── 4. Set monthly limit to 0 → API returns 429 ──────────────────────
    test(
      "setting monthly rate limit to 0 causes API calls to return 429",
      async () => {
        test.skip(
          !createdKeyValue || !accessToken,
          "requires valid key and token"
        );

        const limitRes = await setRateLimit(accessToken, userId, 0, 200);
        expect(
          limitRes.status,
          "Admin rate limit update should succeed"
        ).toBe(200);

        // Wait briefly for limit to propagate
        await new Promise((r) => setTimeout(r, 1000));

        const apiRes = await makeForecastCall(createdKeyValue);
        expect(
          apiRes.status,
          `Expected 429 when monthly limit is 0, got ${apiRes.status}`
        ).toBe(429);
      },
      30_000
    );

    // ── 5. Restore limit → API succeeds again ────────────────────────────
    test(
      "restoring rate limit allows API calls to succeed",
      async () => {
        test.skip(
          !createdKeyValue || !accessToken,
          "requires valid key and token"
        );

        const limitRes = await setRateLimit(accessToken, userId, 10000, 200);
        expect(
          limitRes.status,
          "Admin rate limit restore should succeed"
        ).toBe(200);

        await new Promise((r) => setTimeout(r, 1000));

        const apiRes = await makeForecastCall(createdKeyValue);
        expect(
          apiRes.status,
          `Expected non-429 after restoring limits, got ${apiRes.status}`
        ).not.toBe(429);
      },
      30_000
    );

    // ── 6. Set limit to 2 → 3rd call fails ───────────────────────────────
    test(
      "setting limit to 2 causes the 3rd API call to return 429",
      async () => {
        test.skip(
          !createdKeyValue || !accessToken,
          "requires valid key and token"
        );

        // Reset to high limit first (clear any stale usage)
        await setRateLimit(accessToken, userId, 10000, 200);
        await new Promise((r) => setTimeout(r, 500));

        // Now set to 2
        const limitRes = await setRateLimit(accessToken, userId, 2, 200);
        expect(
          limitRes.status,
          "Admin rate limit update to 2 should succeed"
        ).toBe(200);

        await new Promise((r) => setTimeout(r, 500));

        const call1 = await makeForecastCall(createdKeyValue);
        const call2 = await makeForecastCall(createdKeyValue);
        const call3 = await makeForecastCall(createdKeyValue);

        expect(call1.status, "1st call with limit=2 should succeed").not.toBe(429);
        expect(call2.status, "2nd call with limit=2 should succeed").not.toBe(429);
        expect(call3.status, "3rd call with limit=2 should be 429").toBe(429);
      },
      60_000
    );

    // ── 7. Delete the created API key ────────────────────────────────────
    test("deletes the created API key", async ({ request }) => {
      test.skip(!createdKeyId || !accessToken, "requires created key");

      const res = await request.delete(`/api/keys/${createdKeyId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      expect(res.status(), "Key deletion should succeed").toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);

      // Clear so afterAll doesn't double-delete
      createdKeyId = "";
    });

    // ── 8. Admin: update rate limits for own user ─────────────────────────
    test(
      "admin can update rate limits for any user via admin API",
      async () => {
        test.skip(!accessToken, "requires auth");

        // testdev@nixtla.io is @nixtla.io domain → admin access
        const res = await setRateLimit(accessToken, userId, 5000, 100);
        expect(
          res.status,
          "Admin rate limit update should return 200"
        ).toBe(200);

        const body = await res.json();
        expect(body.success).toBe(true);
      },
      15_000
    );
  }
);
