import { test, expect, DASHBOARD_ROUTES } from "../fixtures/base";

/**
 * Login/logout UI flow E2E tests.
 *
 * Verifies that the auth gate renders correctly on /dashboard and all
 * protected sub-routes. OAuth flows are NOT completed — we only verify
 * navigation starts (redirect to provider URL) when clicking OAuth buttons.
 */

/* ------------------------------------------------------------------ */
/*  1. Login page UI elements                                          */
/* ------------------------------------------------------------------ */

test.describe("Login page — UI elements on /dashboard", () => {
  test("renders GitHub OAuth button", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    const githubBtn = page.getByRole("button", {
      name: /continue with github/i,
    });
    await expect(githubBtn).toBeVisible({ timeout: 15_000 });
  });

  test("renders Google OAuth button", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    const googleBtn = page.getByRole("button", {
      name: /continue with google/i,
    });
    await expect(googleBtn).toBeVisible({ timeout: 15_000 });
  });

  test("renders email input field", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    // Wait for OAuth buttons first (confirms JS hydration of the client component)
    const githubBtn = page.getByRole("button", { name: /continue with github/i });
    await expect(githubBtn).toBeVisible({ timeout: 15_000 });
    // Email input should now be visible
    const emailInput = page.locator('input[type="email"]').first();
    await expect(emailInput).toBeVisible({ timeout: 10_000 });
  });

  test("renders login description text", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    // The login form has "Sign in to your dashboard" as a <p> element (not a heading)
    const signInText = page.getByText(/sign in to your dashboard/i);
    await expect(signInText.first()).toBeVisible({ timeout: 15_000 });
  });
});

/* ------------------------------------------------------------------ */
/*  2. Auth gate layout — no navbar, no footer                        */
/* ------------------------------------------------------------------ */

test.describe("Auth gate layout on /dashboard", () => {
  test('uses data-layout="no-navbar"', async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    const noNavbar = page.locator("[data-layout='no-navbar']");
    await expect(noNavbar.first()).toBeAttached();
  });

  test("does not render global footer", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    const footer = page.locator("footer");
    await expect(footer).toHaveCount(0);
  });
});

/* ------------------------------------------------------------------ */
/*  3. All dashboard sub-routes show auth gate (no sidebar)           */
/* ------------------------------------------------------------------ */

test.describe("Dashboard sub-routes — auth gate rendered, no sidebar", () => {
  for (const route of DASHBOARD_ROUTES) {
    test(`${route} shows auth gate for unauthenticated users`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });

      await test.step("URL stays at same route (no server redirect)", () => {
        const currentPath = new URL(page.url()).pathname;
        expect(currentPath, `Expected URL to remain at ${route} (no server redirect)`).toBe(route);
      });

      await test.step("dashboard sidebar is not rendered", async () => {
        const sidebar = page.locator("[data-slot='sidebar']");
        await expect(sidebar).toHaveCount(0);
      });
    });
  }
});

/* ------------------------------------------------------------------ */
/*  4. OAuth redirect — clicking GitHub button navigates away         */
/* ------------------------------------------------------------------ */

test.describe("OAuth redirect flow", () => {
  test("clicking GitHub button starts OAuth navigation", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    const githubBtn = page.getByRole("button", {
      name: /continue with github/i,
    });
    await expect(githubBtn).toBeVisible({ timeout: 15_000 });

    const startUrl = page.url();
    const navigationPromise = page.waitForEvent("framenavigated", { timeout: 10_000 });
    await githubBtn.click();
    await navigationPromise;
    const newUrl = page.url();
    expect(newUrl).not.toBe(startUrl);
  });
});
