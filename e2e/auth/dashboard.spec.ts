import { test, expect, DASHBOARD_ROUTES } from "../fixtures/base";

/**
 * Dashboard auth E2E tests.
 *
 * Auth is handled entirely client-side by AuthGate. Dashboard sub-routes
 * do NOT redirect server-side — the URL stays the same and the login form
 * is rendered by AuthGate in place of the sidebar/content.
 */

test("dashboard index shows auth gate when unauthenticated", async ({ page }) => {
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

  await test.step("login form is visible", async () => {
    const loginAction = page.getByRole("button", {
      name: /sign in|log in|login|continue with/i,
    });
    await expect(loginAction.first()).toBeVisible({ timeout: 15_000 });
  });

  await test.step("navbar/announcement bar is hidden via no-navbar layout", async () => {
    const noNavbar = page.locator("[data-layout='no-navbar']");
    await expect(noNavbar.first()).toBeAttached();
  });

  await test.step("footer is hidden", async () => {
    const footer = page.locator("footer");
    await expect(footer).toHaveCount(0);
  });
});

test("all dashboard sub-routes respond without server errors", async ({ request }) => {
  for (const route of DASHBOARD_ROUTES) {
    const res = await request.get(route);
    // Routes pass through proxy — no server-side auth block. Should return 200.
    expect(res.status()).toBeLessThan(500);
  }
});

test.describe("dashboard sub-routes show auth gate when unauthenticated", () => {
  for (const route of DASHBOARD_ROUTES) {
    test(`${route} shows auth gate for unauthenticated users`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });

      await test.step("URL stays at same route (no server redirect)", () => {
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
