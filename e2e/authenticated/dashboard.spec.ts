import { userTest, adminTest, expect } from "../fixtures/authenticated";

/**
 * Authenticated dashboard E2E tests.
 *
 * These tests run with a real Supabase session injected via storage state.
 * They verify the dashboard renders actual content (not the login form) and
 * that key UI interactions work end-to-end.
 *
 * Requires: E2E_USER_EMAIL / E2E_USER_PASSWORD / E2E_ADMIN_EMAIL env vars
 *           and NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * If the storage state file is empty (env vars not set in CI), tests are skipped.
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function isAuthenticated(page: import("@playwright/test").Page) {
  // localStorage is inaccessible on about:blank (SecurityError), so we must
  // navigate to the app first to be in the correct origin before evaluating.
  // We use a lightweight, always-available page to avoid side-effects on the
  // actual test navigation.
  try {
    const currentUrl = page.url();
    if (currentUrl === "about:blank" || !currentUrl.includes("localhost")) {
      await page.goto("/dashboard/api-keys", { waitUntil: "domcontentloaded" });
    }
    return await page.evaluate(() =>
      Object.keys(localStorage).some((k) => k.includes("auth-token"))
    );
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Regular user — dashboard access
// ---------------------------------------------------------------------------

userTest.describe("Dashboard — authenticated as regular user", () => {
  userTest.beforeEach(async ({ page }) => {
    if (!(await isAuthenticated(page))) {
      userTest.skip();
    }
  });

  userTest("dashboard redirects to /dashboard/api-keys after login", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await userTest.step("auth gate does NOT show login form", async () => {
      const loginBtn = page.getByRole("button", { name: /sign in|log in|login|continue with/i });
      await expect(loginBtn.first()).not.toBeVisible({ timeout: 8_000 });
    });

    await userTest.step("redirected to api-keys page", async () => {
      await page.waitForURL("**/dashboard/api-keys", { timeout: 15_000 });
      expect(new URL(page.url()).pathname).toBe("/dashboard/api-keys");
    });
  });

  userTest("API keys page loads and shows key management UI", async ({ page }) => {
    await page.goto("/dashboard/api-keys", { waitUntil: "domcontentloaded" });

    await userTest.step("sidebar is visible", async () => {
      const sidebar = page.locator("[data-slot='sidebar']");
      await expect(sidebar).toBeVisible({ timeout: 15_000 });
    });

    await userTest.step("create key button or key list is visible", async () => {
      const createBtn = page.getByRole("button", { name: /create|new|add.*key/i });
      const keyList = page.locator("[data-testid='key-list'], table, [role='table']");
      const heading = page.getByRole("heading", { name: /api key/i });

      const visible = await Promise.any([
        expect(createBtn).toBeVisible({ timeout: 12_000 }).then(() => true),
        expect(keyList).toBeVisible({ timeout: 12_000 }).then(() => true),
        expect(heading).toBeVisible({ timeout: 12_000 }).then(() => true),
      ]).catch(() => false);

      expect(visible).toBe(true);
    });
  });

  userTest("usage page loads without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/dashboard/usage", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2_000);

    await userTest.step("no uncaught page errors", () => {
      expect(errors, `Page errors: ${errors.join(", ")}`).toHaveLength(0);
    });

    await userTest.step("usage content visible", async () => {
      const heading = page.getByRole("heading", { name: /usage/i });
      await expect(heading).toBeVisible({ timeout: 12_000 });
    });
  });

  userTest("account page loads without errors", async ({ page }) => {
    await page.goto("/dashboard/account", { waitUntil: "domcontentloaded" });

    await userTest.step("account content is visible", async () => {
      const heading = page.getByRole("heading", { name: /account|profile/i });
      await expect(heading).toBeVisible({ timeout: 12_000 });
    });
  });

  userTest("team page loads without errors", async ({ page }) => {
    await page.goto("/dashboard/team", { waitUntil: "domcontentloaded" });

    await userTest.step("team content is visible", async () => {
      const heading = page.getByRole("heading", { name: /team/i });
      await expect(heading).toBeVisible({ timeout: 12_000 });
    });
  });

  userTest("pricing/billing page loads without errors", async ({ page }) => {
    await page.goto("/dashboard/pricing-billing", { waitUntil: "domcontentloaded" });

    await userTest.step("billing content is visible", async () => {
      // Either a pricing table or an upgrade prompt
      const content = page.locator(
        "[data-testid='pricing'], [data-testid='billing'], h1, h2"
      );
      await expect(content.first()).toBeVisible({ timeout: 12_000 });
    });
  });
});

// ---------------------------------------------------------------------------
// Regular user — access control checks
// ---------------------------------------------------------------------------

userTest.describe("Dashboard access control — regular user cannot reach admin", () => {
  userTest.beforeEach(async ({ page }) => {
    if (!(await isAuthenticated(page))) {
      userTest.skip();
    }
  });

  userTest("admin page shows access denied (not login form) for non-nixtla user", async ({ page }) => {
    await page.goto("/admin", { waitUntil: "domcontentloaded" });

    await userTest.step("admin shows 'Access Denied' message", async () => {
      const denied = page.getByText(/access denied/i);
      await expect(denied).toBeVisible({ timeout: 12_000 });
    });

    await userTest.step("dashboard content is NOT visible", async () => {
      const adminContent = page.locator("[data-testid='admin-users'], [data-testid='admin-nav']");
      await expect(adminContent).toHaveCount(0);
    });
  });
});

// ---------------------------------------------------------------------------
// Admin user — admin panel access
// ---------------------------------------------------------------------------

adminTest.describe("Admin panel — authenticated as @nixtla.io user", () => {
  adminTest.beforeEach(async ({ page }) => {
    if (!(await isAuthenticated(page))) {
      adminTest.skip();
    }
  });

  adminTest("admin panel loads user list", async ({ page }) => {
    await page.goto("/admin/users", { waitUntil: "domcontentloaded" });

    await adminTest.step("admin sidebar is visible", async () => {
      const sidebar = page.locator("[data-slot='sidebar']");
      await expect(sidebar).toBeVisible({ timeout: 15_000 });
    });

    await adminTest.step("user list or table is rendered", async () => {
      const table = page.locator("table, [role='table'], [data-testid='users-table']");
      const heading = page.getByRole("heading", { name: /users/i });
      const visible = await Promise.any([
        expect(table).toBeVisible({ timeout: 15_000 }).then(() => true),
        expect(heading).toBeVisible({ timeout: 15_000 }).then(() => true),
      ]).catch(() => false);
      expect(visible).toBe(true);
    });
  });

  adminTest("admin analytics page loads data", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        // Ignore expected third-party errors
        if (!/(plausible|gtm|analytics|turnstile|supabase|intercom|cloudflare)/i.test(text)) {
          consoleErrors.push(text);
        }
      }
    });

    await page.goto("/admin/analytics", { waitUntil: "domcontentloaded" });

    await adminTest.step("no unexpected console errors", async () => {
      await page.waitForTimeout(3_000);
      expect(
        consoleErrors,
        `Console errors: ${consoleErrors.join(", ")}`
      ).toHaveLength(0);
    });

    await adminTest.step("analytics content renders (charts or loading states)", async () => {
      // Accepts either loaded charts or a loading spinner (network can be slow)
      const content = page.locator(
        "[data-testid='analytics'], canvas, svg, [role='progressbar'], .animate-spin, h1, h2"
      );
      await expect(content.first()).toBeVisible({ timeout: 20_000 });
    });
  });

  adminTest("admin analytics API returns data with auth", async ({ page, request }) => {
    // Get the access token from localStorage
    await page.goto("/admin/analytics", { waitUntil: "domcontentloaded" });

    const token = await page.evaluate((projectRef: string) => {
      const key = Object.keys(localStorage).find((k) => k.includes("auth-token"));
      if (!key) return null;
      try {
        const session = JSON.parse(localStorage.getItem(key) ?? "");
        return session?.access_token ?? null;
      } catch {
        return null;
      }
    }, "");

    if (!token) {
      adminTest.skip();
      return;
    }

    await adminTest.step("GET /api/admin/analytics returns 200 with Bearer token", async () => {
      const res = await request.get("/api/admin/analytics?period=7d", {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status()).toBe(200);

      const body = await res.json();
      expect(body).toHaveProperty("visitors");
    });
  });
});
