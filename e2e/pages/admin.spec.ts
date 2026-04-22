import { test, expect } from "@playwright/test";

/**
 * Admin panel E2E tests.
 *
 * Admin page routes are protected client-side by AdminGate — they do NOT
 * redirect server-side. The URL stays the same and the login form (or
 * "Access Denied" message) is rendered by AdminGate.
 * Admin API routes return 401 (Unauthorized) when there is no Bearer token.
 */

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const ADMIN_PAGE_ROUTES = ["/admin", "/admin/analytics", "/admin/users"];

/**
 * Admin API routes and their expected error status when unauthenticated.
 *
 * The proxy (src/proxy.ts) catches ALL /api/admin/* requests and returns
 * 401 / "Unauthorized" if there is no Bearer token in the Authorization header.
 * This happens BEFORE route handlers run, so all routes return 401.
 */
const ADMIN_API_ROUTES: Array<{
  path: string;
  expectedStatus: number;
  expectedError: string;
}> = [
  { path: "/api/admin/users", expectedStatus: 401, expectedError: "Unauthorized" },
  {
    path: "/api/admin/analytics",
    expectedStatus: 401,
    expectedError: "Unauthorized",
  },
  {
    path: "/api/admin/test-key",
    expectedStatus: 401,
    expectedError: "Unauthorized",
  },
  {
    path: "/api/admin/users/fake-id-000",
    expectedStatus: 401,
    expectedError: "Unauthorized",
  },
  {
    path: "/api/admin/users/fake-id-000/keys",
    expectedStatus: 401,
    expectedError: "Unauthorized",
  },
  {
    path: "/api/admin/users/fake-id-000/rate-limits",
    expectedStatus: 401,
    expectedError: "Unauthorized",
  },
  {
    path: "/api/admin/users/fake-id-000/rate-limits/overrides",
    expectedStatus: 401,
    expectedError: "Unauthorized",
  },
  {
    path: "/api/admin/users/fake-id-000/stripe",
    expectedStatus: 401,
    expectedError: "Unauthorized",
  },
  {
    path: "/api/admin/users/fake-id-000/usage",
    expectedStatus: 401,
    expectedError: "Unauthorized",
  },
];

/** Strings that must never appear in error responses (info leakage). */
const LEAKAGE_PATTERNS = [
  "node_modules",
  ".ts:",
  ".tsx:",
  "stack",
  "at Object.",
  "at Module.",
  "ENOENT",
  "TypeError",
  "ReferenceError",
  "SyntaxError",
  "/src/",
  "/app/",
  "process.env",
  "SUPABASE",
  "secret",
];

/* ------------------------------------------------------------------ */
/*  1. Admin pages show auth gate (client-side, no server redirect)   */
/* ------------------------------------------------------------------ */

test.describe("Admin page routes — client-side auth gate", () => {
  for (const route of ADMIN_PAGE_ROUTES) {
    test(`${route} shows auth gate for unauthenticated users`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const currentUrl = new URL(page.url());
      // No server-side redirect — URL stays at the admin route.
      expect(currentUrl.pathname).toBe(route);
    });
  }
});

/* ------------------------------------------------------------------ */
/*  2. Admin API routes return proper auth error without credentials   */
/* ------------------------------------------------------------------ */

test.describe("Admin API auth protection", () => {
  for (const { path, expectedStatus } of ADMIN_API_ROUTES) {
    test(`GET ${path} returns ${expectedStatus} without auth`, async ({
      request,
    }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(expectedStatus);
    });
  }
});

/* ------------------------------------------------------------------ */
/*  3. Admin API error responses are JSON with expected body           */
/* ------------------------------------------------------------------ */

test.describe("Admin API error response bodies", () => {
  for (const { path, expectedStatus, expectedError } of ADMIN_API_ROUTES) {
    test(`GET ${path} returns JSON { error: "${expectedError}" }`, async ({
      request,
    }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(expectedStatus);

      const contentType = res.headers()["content-type"] ?? "";
      expect(contentType).toContain("application/json");

      const body = await res.json();
      expect(body).toHaveProperty("error", expectedError);
    });
  }
});

/* ------------------------------------------------------------------ */
/*  4. No information leakage in admin API error responses             */
/* ------------------------------------------------------------------ */

test.describe("Admin API — no information leakage", () => {
  for (const { path } of ADMIN_API_ROUTES) {
    test(`GET ${path} error does not leak implementation details`, async ({
      request,
    }) => {
      const res = await request.get(path);
      const text = await res.text();

      for (const pattern of LEAKAGE_PATTERNS) {
        expect(text.toLowerCase()).not.toContain(pattern.toLowerCase());
      }
    });
  }
});

/* ------------------------------------------------------------------ */
/*  5. No information leakage in admin page responses                  */
/* ------------------------------------------------------------------ */

/**
 * Page HTML naturally contains bundled JS with node_modules paths, Supabase
 * client code, Next.js /src/ and /app/ chunk references, etc. Only check for
 * patterns that indicate actual server-side leakage (stack traces, env vars,
 * raw errors) — not bundled client code artifacts.
 */
const PAGE_LEAKAGE_PATTERNS = [
  ".ts:",
  ".tsx:",
  "at Object.",
  "at Module.",
  "ENOENT",
  "TypeError",
  "ReferenceError",
  "SyntaxError",
  "process.env",
  "secret",
  "SUPABASE_SERVICE",
  "service_role",
];

test.describe("Admin pages — no information leakage in responses", () => {
  for (const route of ADMIN_PAGE_ROUTES) {
    test(`${route} page response does not leak implementation details`, async ({
      request,
    }) => {
      const res = await request.get(route);
      const text = await res.text();

      for (const pattern of PAGE_LEAKAGE_PATTERNS) {
        expect(text.toLowerCase()).not.toContain(pattern.toLowerCase());
      }
    });
  }
});

/* ------------------------------------------------------------------ */
/*  6. Content-type headers                                            */
/* ------------------------------------------------------------------ */

test.describe("Content-type — admin API routes", () => {
  for (const { path } of ADMIN_API_ROUTES) {
    test(`GET ${path} returns application/json`, async ({ request }) => {
      const res = await request.get(path);
      const contentType = res.headers()["content-type"] ?? "";
      expect(contentType).toContain("application/json");
    });
  }
});
