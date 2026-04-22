import { test, expect } from "@playwright/test";

/**
 * Comprehensive E2E tests for API routes.
 *
 * In CI there are NO real Supabase credentials, so every authenticated
 * endpoint must reject unauthenticated requests cleanly (401/403).
 *
 * Admin routes are tested lightly here (basic 401 check) because
 * they are covered in depth in e2e/security/admin-protection.spec.ts.
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Leak patterns that must never appear in error responses. */
const LEAK_PATTERNS = [
  /node_modules/i,
  /\.ts:/,
  /\.js:/,
  /at\s+\w+\s+\(/i, // stack trace lines
  /NEXT_/,
  /process\.env/,
  /\/Users\//,
  /\/home\//,
  /Error:\s+Cannot find module/,
];

function assertNoLeaks(text: string) {
  for (const pattern of LEAK_PATTERNS) {
    expect(text, `Response must not match leak pattern ${pattern}`).not.toMatch(
      pattern,
    );
  }
}

/**
 * Assert the response is valid JSON with an error field and does not leak
 * implementation details.
 */
async function assertJsonError(
  res: import("@playwright/test").APIResponse,
  expectedStatus: number,
) {
  expect(res.status()).toBe(expectedStatus);

  const contentType = res.headers()["content-type"] ?? "";
  expect(contentType).toContain("application/json");

  const text = await res.text();
  assertNoLeaks(text);

  const body = JSON.parse(text);
  expect(body).toHaveProperty("error");
  return body;
}

// ---------------------------------------------------------------------------
// 1. Public endpoints
// ---------------------------------------------------------------------------

test.describe("Public endpoints", () => {
  test("GET /api/status returns 200 with status info", async ({ request }) => {
    const res = await request.get("/api/status");
    expect(res.status()).toBe(200);

    const contentType = res.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");

    const body = await res.json();
    expect(body).toHaveProperty("status");
    expect(body.status).toHaveProperty("indicator");
    expect(body.status).toHaveProperty("description");
  });

  test("GET /api/status response contains no information leaks", async ({
    request,
  }) => {
    const res = await request.get("/api/status");
    const text = await res.text();
    assertNoLeaks(text);
  });
});

// ---------------------------------------------------------------------------
// 2. Auth-protected user-facing endpoints (401 without auth)
// ---------------------------------------------------------------------------

test.describe("Auth-protected endpoints return 401 without auth", () => {
  // Clear any stored auth state so requests are truly unauthenticated
  test.use({ storageState: { cookies: [], origins: [] } });

  const postEndpoints401 = [
    "/api/keys",
    "/api/user/onboard",
    "/api/team/clamp-limits",
    "/api/hubspot/track",
  ];

  for (const path of postEndpoints401) {
    test(`POST ${path} returns 401`, async ({ request }) => {
      const res = await request.post(path, {
        data: {},
        headers: { "Content-Type": "application/json" },
      });
      await assertJsonError(res, 401);
    });
  }

  test("DELETE /api/keys/:id returns 401 with valid numeric ID", async ({ request }) => {
    // Must use valid numeric ID format since route validates ID before auth
    const res = await request.delete("/api/keys/99999999");
    await assertJsonError(res, 401);
  });

  test("PATCH /api/keys/:id returns 401 with valid numeric ID", async ({ request }) => {
    const res = await request.patch("/api/keys/99999999", {
      data: { name: "test" },
      headers: { "Content-Type": "application/json" },
    });
    await assertJsonError(res, 401);
  });

  test("POST /api/chat returns 401", async ({ request }) => {
    const res = await request.post("/api/chat", {
      data: { messages: [], apiKeyId: "fake" },
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).toBe(401);

    const text = await res.text();
    assertNoLeaks(text);
    const body = JSON.parse(text);
    expect(body).toHaveProperty("error");
  });

  test("POST /api/sandbox returns 401 or 403 without nixtla auth", async ({
    request,
  }) => {
    const res = await request.post("/api/sandbox?endpoint=run", {
      data: { code: "console.log(1)" },
      headers: { "Content-Type": "application/json" },
    });
    // sandbox checks getAuthenticatedUser first (returns null -> 403 for non-nixtla)
    // Without any auth at all it returns 403 because user?.email?.endsWith is falsy
    expect([401, 403]).toContain(res.status());

    const text = await res.text();
    assertNoLeaks(text);
    const body = JSON.parse(text);
    expect(body).toHaveProperty("error");
  });

  test("POST /api/timegpt/forecast returns 401", async ({ request }) => {
    const res = await request.post("/api/timegpt/forecast", {
      data: {},
      headers: { "Content-Type": "application/json" },
    });
    await assertJsonError(res, 401);
  });

  test("POST /api/timegpt/cross-validation returns 401", async ({
    request,
  }) => {
    const res = await request.post("/api/timegpt/cross-validation", {
      data: {},
      headers: { "Content-Type": "application/json" },
    });
    await assertJsonError(res, 401);
  });
});

// ---------------------------------------------------------------------------
// 3. Admin endpoints (basic 401 check only — detail tests in admin-protection)
// ---------------------------------------------------------------------------

test.describe("Admin endpoints return 401 without auth", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const adminGetPaths = [
    "/api/admin/analytics",
    "/api/admin/users",
    "/api/admin/users/fake-id",
    "/api/admin/users/fake-id/keys",
    "/api/admin/users/fake-id/rate-limits",
    "/api/admin/users/fake-id/rate-limits/overrides",
    "/api/admin/users/fake-id/stripe",
    "/api/admin/users/fake-id/usage",
  ];

  for (const path of adminGetPaths) {
    test(`GET ${path} returns 401`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(401);

      const body = await res.json();
      expect(body).toHaveProperty("error");
    });
  }

  test("POST /api/admin/test-key returns 401", async ({ request }) => {
    const res = await request.post("/api/admin/test-key", {
      data: {},
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).toBe(401);

    const body = await res.json();
    expect(body).toHaveProperty("error");
  });
});

// ---------------------------------------------------------------------------
// 4. Cron endpoint (protected by CRON_SECRET)
// ---------------------------------------------------------------------------

test.describe("Cron endpoint auth", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("GET /api/cron/rate-limit-revert without Bearer returns 401 or 500", async ({
    request,
  }) => {
    const res = await request.get("/api/cron/rate-limit-revert");
    // 401 if CRON_SECRET is set (wrong token), 500 if CRON_SECRET not configured
    expect([401, 500]).toContain(res.status());

    const text = await res.text();
    assertNoLeaks(text);

    const body = JSON.parse(text);
    expect(body).toHaveProperty("error");
  });

  test("GET /api/cron/rate-limit-revert with wrong Bearer returns 401 or 500", async ({
    request,
  }) => {
    const res = await request.get("/api/cron/rate-limit-revert", {
      headers: { Authorization: "Bearer wrong-secret-value" },
    });
    expect([401, 500]).toContain(res.status());

    const body = await res.json();
    expect(body).toHaveProperty("error");
  });
});

// ---------------------------------------------------------------------------
// 5. Logs endpoint (fire-and-forget, always returns 200)
// ---------------------------------------------------------------------------

test.describe("Logs endpoint", () => {
  test("POST /api/logs with valid event returns 200", async ({ request }) => {
    const res = await request.post("/api/logs", {
      data: {
        event: "page_view", // must be in ALLOWED_LOG_EVENTS allow-list
        properties: { source: "playwright" },
      },
      headers: { "Content-Type": "application/json" },
    });
    // Logs endpoint always returns 200 (never breaks the client)
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body).toEqual({ ok: true });
  });

  test("POST /api/logs without event returns 400", async ({ request }) => {
    const res = await request.post("/api/logs", {
      data: {},
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).toBe(400);

    const body = await res.json();
    expect(body).toHaveProperty("error");
  });
});

// ---------------------------------------------------------------------------
// 6. Playground forecast (requires auth — unauthenticated returns 401)
// ---------------------------------------------------------------------------

test.describe("Playground forecast endpoint", () => {
  test("POST /api/playground/forecast without auth returns 401", async ({
    request,
  }) => {
    // This endpoint now requires authentication — unauthenticated requests are
    // rejected with 401 before input validation runs.
    const res = await request.post("/api/playground/forecast", {
      multipart: {
        apiKey: "",
        model: "timegpt-1",
        horizon: "12",
        frequency: "D",
      },
    });
    expect(res.status()).toBe(401);

    const body = await res.json();
    expect(body).toHaveProperty("error");
  });
});

// ---------------------------------------------------------------------------
// 7. Invalid method tests
// ---------------------------------------------------------------------------

test.describe("Invalid HTTP methods are rejected", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("GET /api/keys returns 405", async ({ request }) => {
    const res = await request.get("/api/keys");
    expect(res.status()).toBe(405);
  });

  test("PUT /api/status returns 405", async ({ request }) => {
    const res = await request.put("/api/status", { data: {} });
    expect(res.status()).toBe(405);
  });

  test("DELETE /api/status returns 405", async ({ request }) => {
    const res = await request.delete("/api/status");
    expect(res.status()).toBe(405);
  });

  test("GET /api/logs returns 405", async ({ request }) => {
    const res = await request.get("/api/logs");
    expect(res.status()).toBe(405);
  });

  test("GET /api/chat returns 405", async ({ request }) => {
    const res = await request.get("/api/chat");
    expect(res.status()).toBe(405);
  });

  test("GET /api/user/onboard returns 405", async ({ request }) => {
    const res = await request.get("/api/user/onboard");
    expect(res.status()).toBe(405);
  });

  test("GET /api/team/clamp-limits returns 405", async ({ request }) => {
    const res = await request.get("/api/team/clamp-limits");
    expect(res.status()).toBe(405);
  });

  test("GET /api/sandbox returns 405", async ({ request }) => {
    const res = await request.get("/api/sandbox");
    expect(res.status()).toBe(405);
  });

  test("GET /api/hubspot/track returns 405", async ({ request }) => {
    const res = await request.get("/api/hubspot/track");
    expect(res.status()).toBe(405);
  });

  test("GET /api/playground/forecast returns 405", async ({ request }) => {
    const res = await request.get("/api/playground/forecast");
    expect(res.status()).toBe(405);
  });
});

// ---------------------------------------------------------------------------
// 8. Invalid route handling (404)
// ---------------------------------------------------------------------------

test.describe("Non-existent API routes", () => {
  test("GET /api/nonexistent returns 404", async ({ request }) => {
    const res = await request.get("/api/nonexistent");
    expect(res.status()).toBe(404);
  });

  test("POST /api/nonexistent returns 404", async ({ request }) => {
    const res = await request.post("/api/nonexistent", {
      data: {},
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).toBe(404);
  });

  test("GET /api/admin/nonexistent returns 401 (proxy catches all /api/admin/*)", async ({ request }) => {
    const res = await request.get("/api/admin/nonexistent");
    // The proxy intercepts all /api/admin/* routes and returns 401 before routing
    expect(res.status()).toBe(401);
  });
});

// ---------------------------------------------------------------------------
// 9. JSON response format for errors
// ---------------------------------------------------------------------------

test.describe("Error responses are valid JSON", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const errorEndpoints: Array<{
    method: "post" | "get" | "delete" | "patch";
    path: string;
  }> = [
    { method: "post", path: "/api/keys" },
    { method: "post", path: "/api/user/onboard" },
    { method: "post", path: "/api/team/clamp-limits" },
    { method: "post", path: "/api/chat" },
    { method: "delete", path: "/api/keys/nonexistent-id" },
    { method: "patch", path: "/api/keys/nonexistent-id" },
    { method: "get", path: "/api/admin/users" },
  ];

  for (const { method, path } of errorEndpoints) {
    test(`${method.toUpperCase()} ${path} error response is valid JSON`, async ({
      request,
    }) => {
      const opts =
        method === "get" || method === "delete"
          ? undefined
          : { data: {}, headers: { "Content-Type": "application/json" } };
      const res = await request[method](path, opts);

      const text = await res.text();
      // Must parse as valid JSON
      expect(() => JSON.parse(text)).not.toThrow();

      const body = JSON.parse(text);
      expect(body).toHaveProperty("error");
      expect(typeof body.error).toBe("string");
    });
  }
});

// ---------------------------------------------------------------------------
// 10. No information leakage in error responses
// ---------------------------------------------------------------------------

test.describe("No information leakage in error responses", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const leakCheckEndpoints = [
    { method: "post" as const, path: "/api/keys" },
    { method: "post" as const, path: "/api/user/onboard" },
    { method: "post" as const, path: "/api/chat" },
    { method: "get" as const, path: "/api/admin/users" },
    { method: "get" as const, path: "/api/cron/rate-limit-revert" },
    { method: "delete" as const, path: "/api/keys/fake-uuid" },
  ];

  for (const { method, path } of leakCheckEndpoints) {
    test(`${method.toUpperCase()} ${path} does not leak internal details`, async ({
      request,
    }) => {
      const opts =
        method === "get" || method === "delete"
          ? undefined
          : { data: {}, headers: { "Content-Type": "application/json" } };
      const res = await request[method](path, opts);
      const text = await res.text();
      assertNoLeaks(text);
    });
  }
});

// ---------------------------------------------------------------------------
// 11. Malicious input handling (no 500 errors)
// ---------------------------------------------------------------------------

test.describe("Malicious input handling", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const XSS_PAYLOAD = '<script>alert("xss")</script>';
  const SQL_INJECTION = "'; DROP TABLE users; --";
  const PROTOTYPE_POLLUTION = '{"__proto__":{"isAdmin":true}}';
  const OVERLONG_STRING = "A".repeat(10_000);

  test("POST /api/logs handles XSS payload without 500", async ({
    request,
  }) => {
    const res = await request.post("/api/logs", {
      data: {
        event: XSS_PAYLOAD,
        properties: { xss: XSS_PAYLOAD },
      },
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).not.toBe(500);
  });

  test("POST /api/logs handles SQL injection payload without 500", async ({
    request,
  }) => {
    const res = await request.post("/api/logs", {
      data: {
        event: SQL_INJECTION,
        properties: { sql: SQL_INJECTION },
      },
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).not.toBe(500);
  });

  test("POST /api/keys handles XSS in body without 500", async ({
    request,
  }) => {
    const res = await request.post("/api/keys", {
      data: {
        teamId: XSS_PAYLOAD,
        name: XSS_PAYLOAD,
      },
      headers: { "Content-Type": "application/json" },
    });
    // Should be 401 (auth fails first) but never 500
    expect(res.status()).not.toBe(500);
  });

  test("POST /api/keys handles SQL injection without 500", async ({
    request,
  }) => {
    const res = await request.post("/api/keys", {
      data: {
        teamId: SQL_INJECTION,
        name: SQL_INJECTION,
      },
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).not.toBe(500);
  });

  test("POST /api/user/onboard handles prototype pollution without 500", async ({
    request,
  }) => {
    const res = await request.post("/api/user/onboard", {
      headers: { "Content-Type": "application/json" },
      data: PROTOTYPE_POLLUTION,
    });
    expect(res.status()).not.toBe(500);
  });

  test("POST /api/logs handles oversized payload without 500", async ({
    request,
  }) => {
    const res = await request.post("/api/logs", {
      data: {
        event: "test",
        properties: { big: OVERLONG_STRING },
      },
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).not.toBe(500);
  });

  test("XSS in URL path parameter does not cause 500", async ({ request }) => {
    const res = await request.delete(
      `/api/keys/${encodeURIComponent(XSS_PAYLOAD)}`,
    );
    // Should be 401 (auth check), never 500
    expect(res.status()).not.toBe(500);
  });

  test("SQL injection in URL path parameter does not cause 500", async ({
    request,
  }) => {
    const res = await request.delete(
      `/api/keys/${encodeURIComponent(SQL_INJECTION)}`,
    );
    expect(res.status()).not.toBe(500);
  });

  test("POST /api/hubspot/track handles unknown event name gracefully", async ({
    request,
  }) => {
    const res = await request.post("/api/hubspot/track", {
      data: {
        eventName: XSS_PAYLOAD,
        email: "test@example.com",
      },
      headers: { "Content-Type": "application/json" },
    });
    // 401 (auth fails first) but never 500
    expect(res.status()).not.toBe(500);
  });

  test("POST /api/chat handles malformed messages array without 500", async ({
    request,
  }) => {
    const res = await request.post("/api/chat", {
      data: {
        messages: "not-an-array",
        apiKeyId: SQL_INJECTION,
        webSearchEnabled: "not-a-boolean",
      },
      headers: { "Content-Type": "application/json" },
    });
    // 401 (auth fails first) but never 500
    expect(res.status()).not.toBe(500);
  });

  test("Invalid JSON body returns 400 not 500", async ({ request }) => {
    const res = await request.post("/api/logs", {
      headers: { "Content-Type": "application/json" },
      data: "this is not json{{{",
    });
    // May be 400 or 200 (logs is lenient), but never 500
    expect(res.status()).not.toBe(500);
  });
});

// ---------------------------------------------------------------------------
// 12. Content-Type header checks
// ---------------------------------------------------------------------------

test.describe("API responses include proper Content-Type", () => {
  test("GET /api/status has application/json content-type", async ({
    request,
  }) => {
    const res = await request.get("/api/status");
    const contentType = res.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");
  });

  test("POST /api/logs response has application/json content-type", async ({
    request,
  }) => {
    const res = await request.post("/api/logs", {
      data: { event: "content_type_test" },
      headers: { "Content-Type": "application/json" },
    });
    const contentType = res.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");
  });

  test("401 error responses have application/json content-type", async ({
    request,
  }) => {
    const res = await request.post("/api/keys", {
      data: {},
      headers: { "Content-Type": "application/json" },
    });
    expect(res.status()).toBe(401);
    const contentType = res.headers()["content-type"] ?? "";
    expect(contentType).toContain("application/json");
  });
});
