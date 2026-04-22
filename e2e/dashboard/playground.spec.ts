import { test, expect } from "@playwright/test";

/**
 * Playground E2E tests.
 *
 * Tests the data forecasting playground at /dashboard/playground.
 *
 * The playground is wrapped by AuthGate (in the dashboard layout), so
 * unauthenticated users see a login form — not the playground UI.
 * Tests here cover:
 *   1. Unauthenticated flow — auth gate renders correctly (no crash, login form shown)
 *   2. API endpoint protection — /api/playground/forecast requires auth
 */

const ROUTE = "/dashboard/playground";

// ---------------------------------------------------------------------------
// 1. Page responds without server errors when unauthenticated
// ---------------------------------------------------------------------------

test("playground page responds without server errors (unauthenticated)", async ({
  page,
}) => {
  const response = await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(500);
  expect(response!.status()).toBeGreaterThanOrEqual(200);
});

// ---------------------------------------------------------------------------
// 2. Auth gate is shown for unauthenticated users (login form, not playground)
// ---------------------------------------------------------------------------

test("playground shows login form for unauthenticated users", async ({
  page,
}) => {
  await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

  // URL stays at the route — no server-side redirect; auth gate is client-side
  await test.step("URL stays at /dashboard/playground", () => {
    const currentPath = new URL(page.url()).pathname;
    expect(currentPath).toBe(ROUTE);
  });

  await test.step("login form is visible", async () => {
    const loginBtn = page.getByRole("button", {
      name: /sign in|log in|login|continue with/i,
    });
    await expect(loginBtn.first()).toBeVisible({ timeout: 15_000 });
  });
});

// ---------------------------------------------------------------------------
// 3. Dashboard sidebar is NOT rendered for unauthenticated users
// ---------------------------------------------------------------------------

test("playground does not render the dashboard sidebar when unauthenticated", async ({
  page,
}) => {
  await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

  const sidebar = page.locator("[data-slot='sidebar']");
  await expect(sidebar).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// 4. No-navbar layout wrapper is present
// ---------------------------------------------------------------------------

test('playground uses data-layout="no-navbar"', async ({ page }) => {
  await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

  const layoutEl = page.locator('[data-layout="no-navbar"]');
  await expect(layoutEl).toBeAttached();
});

// ---------------------------------------------------------------------------
// 5. No critical JS errors on playground load (unauthenticated)
// ---------------------------------------------------------------------------

test("no critical JS errors on playground load", async ({ page }) => {
  const errors: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      const ignoredPatterns = [
        /supabase/i,
        /auth/i,
        /failed to fetch/i,
        /failed to load resource/i,
        /net::ERR/i,
        /hydration/i,
        /intercom/i,
        /turnstile/i,
        /captcha/i,
        /cloudflare/i,
        /analytics/i,
        /gtm/i,
        /plausible/i,
        /_vercel\//i,
        /MIME type/i,
        /script\.js/i,
        /speed-insights/i,
        /404 \(Not Found\)/i,
        /script-src.*default-src.*fallback/i,
        /xr-spatial-tracking/i,
        /font-size:0;color:transparent/i,
      ];
      const isIgnored = ignoredPatterns.some((p) => p.test(text));
      if (!isIgnored) {
        errors.push(text);
      }
    }
  });

  await page.goto(ROUTE, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2_000);

  expect(
    errors,
    `Unexpected console errors:\n${errors.join("\n")}`
  ).toHaveLength(0);
});

// ---------------------------------------------------------------------------
// 6. No uncaught page errors on playground load
// ---------------------------------------------------------------------------

test("no uncaught page errors on playground load", async ({ page }) => {
  const pageErrors: string[] = [];

  page.on("pageerror", (err) => {
    const msg = err.message;
    const ignoredPatterns = [
      /supabase/i,
      /auth/i,
      /fetch/i,
      /network/i,
      /intercom/i,
      /turnstile/i,
    ];
    if (!ignoredPatterns.some((p) => p.test(msg))) {
      pageErrors.push(msg);
    }
  });

  await page.goto(ROUTE, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2_000);

  expect(
    pageErrors,
    `Uncaught page errors:\n${pageErrors.join("\n")}`
  ).toHaveLength(0);
});

// ---------------------------------------------------------------------------
// 7. /api/playground/forecast requires authentication (returns 401 without auth)
// ---------------------------------------------------------------------------

test("POST /api/playground/forecast returns 401 without auth", async ({
  request,
}) => {
  const res = await request.post("/api/playground/forecast", {
    multipart: {
      apiKey: "test-key",
      model: "timegpt-1",
      horizon: "12",
      frequency: "h",
    },
  });

  // Must deny unauthenticated access — any 4xx is acceptable
  // (401 = no auth, 400 = missing file, 403 = forbidden)
  expect(res.status()).toBeGreaterThanOrEqual(400);
  expect(res.status()).toBeLessThan(500);
});

// ---------------------------------------------------------------------------
// 8. /api/playground/forecast rejects invalid Bearer token
// ---------------------------------------------------------------------------

test("POST /api/playground/forecast denies invalid Bearer token", async ({
  request,
}) => {
  const res = await request.post("/api/playground/forecast", {
    headers: { Authorization: "Bearer invalid.token.value" },
    multipart: {
      apiKey: "test-key",
      model: "timegpt-1",
      horizon: "12",
      frequency: "h",
    },
  });

  // Invalid token must NEVER grant access (2xx).
  // CI without Supabase secrets may return 500; both cases deny access.
  expect(
    res.status(),
    `Invalid Bearer token must not grant access. Got ${res.status()}`
  ).toBeGreaterThanOrEqual(400);
});
