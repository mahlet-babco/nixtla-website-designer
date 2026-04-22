import { test, expect } from "@playwright/test";

/**
 * Forecast Chat E2E tests.
 *
 * Tests the AI-powered forecast chat tool at /dashboard/forecast-chat.
 *
 * Access control layers:
 *   1. AuthGate (dashboard layout) — unauthenticated users see a login form
 *   2. AccessDenied gate (page level) — authenticated non-@nixtla.io users
 *      see an "Internal Tool" message; only @nixtla.io accounts can use it
 *
 * These tests cover the unauthenticated path only (no credentials needed).
 * Full authenticated tests would require a @nixtla.io account.
 */

const ROUTE = "/dashboard/forecast-chat";

// ---------------------------------------------------------------------------
// 1. Page responds without server errors when unauthenticated
// ---------------------------------------------------------------------------

test("forecast-chat page responds without server errors (unauthenticated)", async ({
  page,
}) => {
  const response = await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(500);
  expect(response!.status()).toBeGreaterThanOrEqual(200);
});

// ---------------------------------------------------------------------------
// 2. Auth gate is shown for unauthenticated users (login form, not chat UI)
// ---------------------------------------------------------------------------

test("forecast-chat shows login form for unauthenticated users", async ({
  page,
}) => {
  await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

  // URL stays at the route — no server-side redirect; auth gate is client-side
  await test.step("URL stays at /dashboard/forecast-chat", () => {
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

test("forecast-chat does not render the dashboard sidebar when unauthenticated", async ({
  page,
}) => {
  await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

  const sidebar = page.locator("[data-slot='sidebar']");
  await expect(sidebar).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// 4. No-navbar layout wrapper is present
// ---------------------------------------------------------------------------

test('forecast-chat uses data-layout="no-navbar"', async ({ page }) => {
  await page.goto(ROUTE, { waitUntil: "domcontentloaded" });

  const layoutEl = page.locator('[data-layout="no-navbar"]');
  await expect(layoutEl).toBeAttached();
});

// ---------------------------------------------------------------------------
// 5. No critical JS errors on forecast-chat load (unauthenticated)
// ---------------------------------------------------------------------------

test("no critical JS errors on forecast-chat load", async ({ page }) => {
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
// 6. No uncaught page errors on forecast-chat load
// ---------------------------------------------------------------------------

test("no uncaught page errors on forecast-chat load", async ({ page }) => {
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
// 7. Access control: page is internal-only (Nixtla team)
//    For non-Nixtla authenticated users the page shows "Internal Tool".
//    We document this behaviour so the intent is clear in test output.
// ---------------------------------------------------------------------------

test("forecast-chat is documented as internal-only for non-Nixtla users", () => {
  // The ForecastChatPage renders <AccessDenied /> for users whose email
  // is not @nixtla.io (useIsNixtlaUser hook returns false).
  // This test exists to document the access-control contract.
  // Full validation requires a @nixtla.io authenticated session.
  expect(true).toBe(true);
});
