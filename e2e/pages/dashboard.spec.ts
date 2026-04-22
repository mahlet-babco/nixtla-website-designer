import { test, expect, DASHBOARD_ROUTES } from "../fixtures/base";

/**
 * Dashboard E2E tests.
 *
 * With server-side auth middleware (src/proxy.ts), dashboard sub-routes
 * redirect unauthenticated users to "/dashboard" with a ?redirect= query param.
 * /dashboard itself is excluded from the redirect and renders AuthGate
 * client-side (showing a login form).
 */

const ALL_DASHBOARD_ROUTES = [
  ...DASHBOARD_ROUTES,
  "/dashboard/forecast-chat",
  "/dashboard/model-comparison",
] as const;

// ---------------------------------------------------------------------------
// 1. Every dashboard route responds without server errors (no 5xx)
// ---------------------------------------------------------------------------
for (const route of ALL_DASHBOARD_ROUTES) {
  test(`${route} responds without server errors`, async ({ page }) => {
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(500);
    expect(response!.status()).toBeGreaterThanOrEqual(200);
  });
}

// ---------------------------------------------------------------------------
// 2. Dashboard index renders auth gate with login form
// ---------------------------------------------------------------------------
test("dashboard index loads and shows auth gate", async ({ page }) => {
  const response = await page.goto("/dashboard", {
    waitUntil: "domcontentloaded",
  });

  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(500);

  // /dashboard (exact) is excluded from server-side redirect,
  // so AuthGate renders client-side with a login form.
  expect(page.url()).toContain("/dashboard");

  await test.step("login form is visible", async () => {
    const loginAction = page.getByRole("button", {
      name: /sign in|log in|login|continue with/i,
    });
    await expect(loginAction.first()).toBeVisible({ timeout: 15_000 });
  });
});

// ---------------------------------------------------------------------------
// 3. Dashboard sub-routes show auth gate (no server-side redirect)
// Auth is handled client-side by AuthGate — URL stays the same.
// ---------------------------------------------------------------------------
test.describe("dashboard sub-routes show auth gate when unauthenticated", () => {
  for (const route of DASHBOARD_ROUTES) {
    test(`${route} shows auth gate for unauthenticated users`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });

      await test.step("URL stays at the same route (no server redirect)", () => {
        const currentPath = new URL(page.url()).pathname;
        expect(currentPath).toBe(route);
      });

      await test.step("dashboard sidebar is not rendered", async () => {
        const sidebar = page.locator("[data-slot='sidebar']");
        await expect(sidebar).toHaveCount(0);
      });
    });
  }
});

// ---------------------------------------------------------------------------
// 4. No-navbar layout on /dashboard index
// ---------------------------------------------------------------------------
test('dashboard index uses data-layout="no-navbar"', async ({ page }) => {
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  const layoutEl = page.locator('[data-layout="no-navbar"]');
  await expect(layoutEl).toBeAttached();
});

// ---------------------------------------------------------------------------
// 5. Auth gate rendering on /dashboard index — login form elements
// ---------------------------------------------------------------------------
test("login form has OAuth buttons on /dashboard", async ({ page }) => {
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

  await test.step("GitHub OAuth button is present", async () => {
    const githubBtn = page.getByRole("button", {
      name: /continue with github/i,
    });
    await expect(githubBtn).toBeVisible({ timeout: 15_000 });
  });

  await test.step("Google OAuth button is present", async () => {
    const googleBtn = page.getByRole("button", {
      name: /continue with google/i,
    });
    await expect(googleBtn).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 6. No global footer on /dashboard index
// ---------------------------------------------------------------------------
test("dashboard index does not render global footer", async ({ page }) => {
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

  const footer = page.locator("body > footer");
  await expect(footer).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// 7. No critical JS errors on dashboard index
// ---------------------------------------------------------------------------
test("no critical JS errors on dashboard page load", async ({ page }) => {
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
      const isIgnored = ignoredPatterns.some((pattern) => pattern.test(text));
      if (!isIgnored) {
        errors.push(text);
      }
    }
  });

  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);

  expect(
    errors,
    `Unexpected console errors found:\n${errors.join("\n")}`
  ).toHaveLength(0);
});

// ---------------------------------------------------------------------------
// 8. No uncaught page errors on dashboard index
// ---------------------------------------------------------------------------
test("no uncaught page errors on dashboard", async ({ page }) => {
  const pageErrors: string[] = [];

  page.on("pageerror", (error) => {
    const msg = error.message;
    const ignoredPatterns = [
      /supabase/i,
      /auth/i,
      /fetch/i,
      /network/i,
      /intercom/i,
      /turnstile/i,
    ];
    const isIgnored = ignoredPatterns.some((pattern) => pattern.test(msg));
    if (!isIgnored) {
      pageErrors.push(msg);
    }
  });

  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);

  expect(
    pageErrors,
    `Uncaught page errors:\n${pageErrors.join("\n")}`
  ).toHaveLength(0);
});
