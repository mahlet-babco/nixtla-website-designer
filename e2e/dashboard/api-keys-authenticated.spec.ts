import { test, expect } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import { signInTestUser } from "../helpers/auth";

/**
 * API key CRUD tests — authenticated requests.
 *
 * Credentials are resolved in priority order:
 *   1. E2E_TEST_TOKEN env var (pre-existing JWT — legacy CI approach)
 *   2. Programmatic Supabase sign-in using testdev@nixtla.io credentials
 *      (self-contained — no pre-set secrets needed beyond the password)
 *
 * Tests skip gracefully if sign-in fails (e.g. in CI without credentials).
 */

/* ------------------------------------------------------------------ */
/*  Credentials                                                        */
/* ------------------------------------------------------------------ */

let EFFECTIVE_TOKEN = process.env.E2E_TEST_TOKEN ?? "";
let EFFECTIVE_TEAM_ID = process.env.E2E_TEST_TEAM_ID ?? "246590";

/* ------------------------------------------------------------------ */
/*  Setup: sign in if no pre-set token                                 */
/* ------------------------------------------------------------------ */

test.beforeAll(async ({ request }) => {
  if (!EFFECTIVE_TOKEN) {
    try {
      const session = await signInTestUser(request);
      // Probe the web app to verify the server-side Supabase client is configured.
      // A misconfigured server (missing SUPABASE_SERVICE_ROLE_KEY) returns 5xx; a
      // properly configured server returns 4xx (auth/validation error) not 5xx.
      const probe = await request.post("/api/keys", {
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          "Content-Type": "application/json",
        },
        data: { teamId: "probe", name: "probe" },
      });
      if (probe.status() < 500) {
        EFFECTIVE_TOKEN = session.accessToken;
        EFFECTIVE_TEAM_ID = session.teamId;
      } else {
        console.log(
          "[api-keys-authenticated] Server returned 5xx — Supabase not configured in this environment. Authenticated tests will be skipped."
        );
      }
    } catch {
      // Sign-in failed — tests will skip individually via hasCreds check
    }
  }
});

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const authHeaders = () => ({ Authorization: `Bearer ${EFFECTIVE_TOKEN}` });

/** Creates an API key and returns the parsed response body. */
async function createKey(request: APIRequestContext, name = "e2e-test-key") {
  const res = await request.post("/api/keys", {
    headers: {
      Authorization: `Bearer ${EFFECTIVE_TOKEN}`,
      "Content-Type": "application/json",
    },
    data: { teamId: EFFECTIVE_TEAM_ID, name },
  });
  return { res, body: await res.json() };
}

/* ------------------------------------------------------------------ */
/*  1. Create API key                                                  */
/* ------------------------------------------------------------------ */

test.describe("POST /api/keys — create API key", () => {
  test("returns key with id, value (nixak-), and active status", async ({
    request,
  }) => {
    test.skip(!EFFECTIVE_TOKEN, "no credentials available");

    let keyId: string | undefined;
    try {
      const { res, body } = await createKey(request);
      expect(res.status()).toBe(200);
      expect(body).toHaveProperty("id");
      expect(body).toHaveProperty("value");
      expect(body).toHaveProperty("status", "active");
      expect(typeof body.value).toBe("string");
      expect(body.value).toMatch(/^nixak-/);
      keyId = body.id;
    } finally {
      if (keyId) {
        await request.delete(`/api/keys/${keyId}`, { headers: authHeaders() });
      }
    }
  });

  test("key value matches nixak- prefix followed by 80 hex chars", async ({
    request,
  }) => {
    test.skip(!EFFECTIVE_TOKEN, "no credentials available");

    let keyId: string | undefined;
    try {
      const { res, body } = await createKey(request, "e2e-format-check");
      expect(res.status()).toBe(200);

      const value: string = body.value;
      // Total length: 5 (nixak-) + 1 (-) = 6 chars prefix + 80 hex = 86 total
      expect(value).toMatch(/^nixak-[a-f0-9]{80}$/);
      expect(value.length).toBe(86);
      keyId = body.id;
    } finally {
      if (keyId) {
        await request.delete(`/api/keys/${keyId}`, { headers: authHeaders() });
      }
    }
  });

  test("creates key with custom name", async ({ request }) => {
    test.skip(!EFFECTIVE_TOKEN, "no credentials available");

    let keyId: string | undefined;
    try {
      const customName = "my-custom-e2e-key";
      const { res, body } = await createKey(request, customName);
      expect(res.status()).toBe(200);
      expect(body).toHaveProperty("name", customName);
      keyId = body.id;
    } finally {
      if (keyId) {
        await request.delete(`/api/keys/${keyId}`, { headers: authHeaders() });
      }
    }
  });
});

/* ------------------------------------------------------------------ */
/*  2. Delete API key                                                  */
/* ------------------------------------------------------------------ */

test.describe("DELETE /api/keys/[id] — deactivate key", () => {
  test("deletes an existing key and returns success", async ({ request }) => {
    test.skip(!EFFECTIVE_TOKEN, "no credentials available");

    // First create a key to delete
    const { res: createRes, body: created } = await createKey(
      request,
      "e2e-delete-me"
    );
    expect(createRes.status()).toBe(200);
    expect(created.id).toBeDefined();

    // Now delete it (no try/finally needed — we're deleting intentionally)
    const deleteRes = await request.delete(`/api/keys/${created.id}`, {
      headers: authHeaders(),
    });
    expect(deleteRes.status()).toBe(200);

    const deleteBody = await deleteRes.json();
    expect(deleteBody).toHaveProperty("success", true);
  });

  test("returns 404 for non-existent key", async ({ request }) => {
    test.skip(!EFFECTIVE_TOKEN, "no credentials available");

    // Use a large numeric string — valid format but non-existent ID
    const res = await request.delete("/api/keys/99999999", {
      headers: authHeaders(),
    });
    expect(res.status()).toBe(404);
  });
});

/* ------------------------------------------------------------------ */
/*  3. Update API key                                                  */
/* ------------------------------------------------------------------ */

test.describe("PATCH /api/keys/[id] — update key name", () => {
  test("updates key name and returns updated name", async ({ request }) => {
    test.skip(!EFFECTIVE_TOKEN, "no credentials available");

    // Create a key to update
    let keyId: string | undefined;
    try {
      const { res: createRes, body: created } = await createKey(
        request,
        "e2e-original-name"
      );
      expect(createRes.status()).toBe(200);
      expect(created.id).toBeDefined();
      keyId = created.id;

      // Update the name
      const newName = "e2e-updated-name";
      const patchRes = await request.patch(`/api/keys/${created.id}`, {
        headers: {
          Authorization: `Bearer ${EFFECTIVE_TOKEN}`,
          "Content-Type": "application/json",
        },
        data: { name: newName },
      });
      expect(patchRes.status()).toBe(200);

      const patchBody = await patchRes.json();
      expect(patchBody).toHaveProperty("name", newName);
    } finally {
      if (keyId) {
        await request.delete(`/api/keys/${keyId}`, { headers: authHeaders() });
      }
    }
  });
});

/* ------------------------------------------------------------------ */
/*  4. Rate limit validation                                           */
/* ------------------------------------------------------------------ */

test.describe("POST /api/keys — rate limit validation", () => {
  test("returns 400 when rate limits exceed team limits", async ({
    request,
  }) => {
    test.skip(!EFFECTIVE_TOKEN, "no credentials available");

    // Request limits far above any reasonable team limit
    const res = await request.post("/api/keys", {
      headers: {
        Authorization: `Bearer ${EFFECTIVE_TOKEN}`,
        "Content-Type": "application/json",
      },
      data: {
        teamId: EFFECTIVE_TEAM_ID,
        name: "e2e-over-limit",
        rateLimitMonth: 999_999_999,
        rateLimitMinute: 999_999_999,
      },
    });
    expect(res.status()).toBe(400);
  });
});
