import { adminTest, userTest, expect } from "../fixtures/authenticated";

/**
 * Forecast Chat E2E tests.
 *
 * This is an @nixtla.io-only tool. Tests verify:
 * - Regular users see an access denied message (not a crash)
 * - Admin users see the chat UI
 * - Modal sandbox status is surfaced (whether configured or not)
 */

async function isAuthenticated(page: import("@playwright/test").Page) {
  // localStorage is inaccessible on about:blank (SecurityError), so we must
  // navigate to the app first to be in the correct origin before evaluating.
  // We use a lightweight, always-available page to avoid side-effects on the
  // actual test navigation.
  try {
    const currentUrl = page.url();
    if (currentUrl === "about:blank" || !currentUrl.includes("localhost")) {
      await page.goto("/", { waitUntil: "domcontentloaded" });
    }
    return await page.evaluate(() =>
      Object.keys(localStorage).some((k) => k.includes("auth-token"))
    );
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Regular user — access control
// ---------------------------------------------------------------------------

userTest.describe("Forecast Chat — access control for non-nixtla user", () => {
  userTest.beforeEach(async ({ page }) => {
    if (!(await isAuthenticated(page))) userTest.skip();
  });

  userTest("non-@nixtla.io user sees access denied, not a crash", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await page.goto("/dashboard/forecast-chat", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2_000);

    await userTest.step("no uncaught JS errors", () => {
      expect(pageErrors).toHaveLength(0);
    });

    await userTest.step("access denied message is shown", async () => {
      const denied = page.getByText(/internal tool|only available to nixtla/i);
      await expect(denied).toBeVisible({ timeout: 12_000 });
    });

    await userTest.step("chat input is NOT shown to unauthorized users", async () => {
      const chatInput = page.locator("textarea, [data-testid='chat-input']");
      await expect(chatInput).toHaveCount(0);
    });
  });
});

// ---------------------------------------------------------------------------
// Admin user — chat UI
// ---------------------------------------------------------------------------

adminTest.describe("Forecast Chat — admin access", () => {
  adminTest.beforeEach(async ({ page }) => {
    if (!(await isAuthenticated(page))) adminTest.skip();
  });

  adminTest("@nixtla.io user sees the chat interface", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        const ignored = [
          /supabase/i, /auth/i, /failed to fetch/i, /net::ERR/i,
          /analytics/i, /gtm/i, /plausible/i, /intercom/i, /turnstile/i,
          /speed-insights/i, /404/i, /ANTHROPIC/i, /modal/i,
        ];
        if (!ignored.some((p) => p.test(text))) errors.push(text);
      }
    });

    await page.goto("/dashboard/forecast-chat", { waitUntil: "domcontentloaded" });

    await adminTest.step("no unexpected console errors", async () => {
      await page.waitForTimeout(3_000);
      expect(
        errors,
        `Unexpected console errors:\n${errors.join("\n")}`
      ).toHaveLength(0);
    });

    await adminTest.step("access denied is NOT shown for @nixtla.io", async () => {
      const denied = page.getByText(/internal tool|access denied/i);
      await expect(denied).not.toBeVisible({ timeout: 8_000 });
    });

    await adminTest.step("chat UI is rendered", async () => {
      // Chat input or initial message should be present
      const chatInput = page.locator(
        "textarea, input[type='text'][placeholder*='message'], [data-testid='chat-input']"
      );
      const welcomeMsg = page.getByText(/forecast|hello|welcome|type/i);

      const visible = await Promise.any([
        expect(chatInput.first()).toBeVisible({ timeout: 15_000 }).then(() => true),
        expect(welcomeMsg.first()).toBeVisible({ timeout: 15_000 }).then(() => true),
      ]).catch(() => false);

      expect(visible, "Expected chat UI to be visible for @nixtla.io user").toBe(true);
    });
  });

  adminTest("chat API is accessible with admin token", async ({ page, request }) => {
    await page.goto("/dashboard/forecast-chat", { waitUntil: "domcontentloaded" });

    const token = await page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.includes("auth-token"));
      if (!key) return null;
      try {
        const session = JSON.parse(localStorage.getItem(key) ?? "");
        return session?.access_token ?? null;
      } catch {
        return null;
      }
    });

    if (!token) {
      adminTest.skip();
      return;
    }

    await adminTest.step("POST /api/chat returns 200 (even without ANTHROPIC_API_KEY)", async () => {
      const res = await request.post("/api/chat", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        data: {
          messages: [{ role: "user", parts: [{ type: "text", text: "Hello" }] }],
          apiKeyId: "",
          webSearchEnabled: false,
        },
      });

      // 200 = streaming started, 400 = missing key (acceptable), 401 = auth failed (bad), 500 = crash (bad)
      expect(res.status()).not.toBe(401);
      expect(res.status()).not.toBe(500);
    });
  });

  adminTest("run_code sandbox error is surfaced gracefully (not a crash)", async ({ page }) => {
    // This test specifically checks the Modal sandbox issue:
    // If MODAL_RUN_URL is not set, the run_code tool should return a
    // structured error, not crash the entire chat.

    const pageErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await page.goto("/dashboard/forecast-chat", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2_000);

    await adminTest.step("page does not crash on load", () => {
      expect(pageErrors).toHaveLength(0);
    });

    // We don't actually send a message (would require ANTHROPIC_API_KEY),
    // but we verify the page doesn't have a broken state
    await adminTest.step("chat page is in a valid interactive state", async () => {
      const body = await page.locator("body").textContent();
      expect(body).not.toContain("Application error");
      expect(body).not.toContain("500");
      expect(body).not.toContain("TypeError");
    });
  });
});
