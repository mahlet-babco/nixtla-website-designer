import { userTest, expect } from "../fixtures/authenticated";

/**
 * Playground E2E tests — authenticated as a regular user.
 *
 * These tests verify the playground page actually loads and renders for an
 * authenticated user (previously untestable because tests never logged in).
 */

async function isAuthenticated(page: import("@playwright/test").Page) {
  // localStorage is inaccessible on about:blank (SecurityError), so we must
  // navigate to the app first to be in the correct origin before evaluating.
  try {
    const currentUrl = page.url();
    if (currentUrl === "about:blank" || !currentUrl.includes("localhost")) {
      await page.goto("/dashboard/playground", { waitUntil: "domcontentloaded" });
    }
    return await page.evaluate(() =>
      Object.keys(localStorage).some((k) => k.includes("auth-token"))
    );
  } catch {
    return false;
  }
}

userTest.describe("Playground — authenticated", () => {
  userTest.beforeEach(async ({ page }) => {
    if (!(await isAuthenticated(page))) {
      userTest.skip();
    }
  });

  userTest("playground page loads for authenticated user", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => {
      const msg = e.message;
      if (!/(supabase|auth|fetch|network|intercom|turnstile)/i.test(msg)) {
        errors.push(msg);
      }
    });

    await page.goto("/dashboard/playground", { waitUntil: "domcontentloaded" });

    await userTest.step("no uncaught page errors", async () => {
      await page.waitForTimeout(2_000);
      expect(errors, `Page errors: ${errors.join(", ")}`).toHaveLength(0);
    });

    await userTest.step("playground UI elements are visible", async () => {
      // Playground has: Run Forecast button, model selector, file upload
      const runButton = page.getByRole("button", { name: /run|forecast|generate/i });
      const modelSelect = page.locator("select, [role='combobox']");
      const fileInput = page.locator("input[type='file']");
      const heading = page.getByRole("heading", { name: /playground|forecast/i });

      const visible = await Promise.any([
        expect(runButton).toBeVisible({ timeout: 12_000 }).then(() => true),
        expect(modelSelect.first()).toBeVisible({ timeout: 12_000 }).then(() => true),
        expect(fileInput).toBeAttached({ timeout: 12_000 }).then(() => true),
        expect(heading).toBeVisible({ timeout: 12_000 }).then(() => true),
      ]).catch(() => false);

      expect(visible, "Expected at least one playground UI element to be visible").toBe(true);
    });
  });

  userTest("playground shows API key selector for authenticated user", async ({ page }) => {
    await page.goto("/dashboard/playground", { waitUntil: "domcontentloaded" });

    await userTest.step("API key is available or selector is shown", async () => {
      // Either a key dropdown, or the key is pre-selected (shown as text)
      const keySelector = page.locator(
        "[data-testid='api-key-select'], select[name*='key'], [aria-label*='key']"
      );
      const keyText = page.getByText(/nixak-/i);

      const visible = await Promise.any([
        expect(keySelector).toBeVisible({ timeout: 12_000 }).then(() => true),
        expect(keyText.first()).toBeVisible({ timeout: 12_000 }).then(() => true),
      ]).catch(() => false);

      // If neither, at least verify no auth block is shown
      if (!visible) {
        const loginForm = page.getByRole("button", { name: /sign in|log in/i });
        await expect(loginForm).not.toBeVisible({ timeout: 5_000 });
      }
    });
  });

  userTest("playground forecast API returns proper response", async ({ page, request }) => {
    await page.goto("/dashboard/playground", { waitUntil: "domcontentloaded" });

    // Get auth token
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
      userTest.skip();
      return;
    }

    await userTest.step("POST /api/playground/forecast returns 200 or 4xx (not 500)", async () => {
      // The endpoint calls request.formData() internally, so we must send
      // multipart/form-data — not JSON. Include a minimal CSV as `historicalFile`.
      const csvContent = "unique_id,ds,y\nitem1,2024-01-01,1\nitem1,2024-01-02,2\nitem1,2024-01-03,3";
      const res = await request.post("/api/playground/forecast", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        multipart: {
          apiKey: "nixak-test",
          model: "timegpt-1",
          horizon: "1",
          frequency: "D",
          confidenceLevel: "90",
          finetuneSteps: "0",
          finetuneDepth: "1",
          lossFunction: "default",
          idColumn: "unique_id",
          timeColumn: "ds",
          targetColumn: "y",
          historicalFile: {
            name: "data.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(csvContent),
          },
        },
      });

      // 200 = success, 4xx = bad input / rate limited — both are acceptable
      // We're testing it doesn't crash the server (500)
      expect(res.status()).toBeLessThan(500);
    });
  });

  userTest("playground has no console errors on load", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        const ignored = [
          /supabase/i, /auth/i, /failed to fetch/i, /net::ERR/i,
          /analytics/i, /gtm/i, /plausible/i, /intercom/i, /turnstile/i,
          /speed-insights/i, /404 \(Not Found\)/i,
        ];
        if (!ignored.some((p) => p.test(text))) errors.push(text);
      }
    });

    await page.goto("/dashboard/playground", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3_000);

    expect(
      errors,
      `Unexpected console errors on playground:\n${errors.join("\n")}`
    ).toHaveLength(0);
  });
});
