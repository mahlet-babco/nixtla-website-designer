import { test, expect } from "@playwright/test";

const PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD ?? "ci-test-preview-password";

/**
 * Cookie security tests.
 *
 * These tests run WITHOUT pre-set cookies so they can exercise the
 * real preview-auth flow and inspect the cookie that the server sets.
 *
 * PREVIEW_PASSWORD must be set in the environment (or the CI workflow must
 * pass it via the PREVIEW_PASSWORD env var). The test reads the value at
 * runtime so it stays in sync with whatever the server expects.
 */
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Cookie flags and values", () => {
  test("preview auth cookie contains HMAC token, not raw password", async ({
    page,
  }) => {
    // 1. Navigate to /documentation — without the cookie we should be
    //    redirected to /preview-auth
    await page.goto("/documentation", { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/preview-auth**");

    // 2. Wait for the cookie consent banner overlay to appear (hydration may be slow)
    //    then dismiss it so it doesn't block the submit button click.
    const overlay = page.locator('[aria-label="Close dialog"][aria-hidden="false"]');
    await overlay.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {});
    if (await overlay.isVisible()) {
      await page.keyboard.press("Escape");
      await overlay.waitFor({ state: "hidden", timeout: 5_000 });
    }

    // 3. Fill the password form and submit
    await page.fill('input[name="password"]', PREVIEW_PASSWORD);
    await page.click('button[type="submit"]');

    // 4. After successful auth the server redirects back to /documentation
    await page.waitForURL("**/documentation**", { timeout: 30_000 });

    // 5. Read the preview-auth cookie
    const cookies = await page.context().cookies();
    const previewCookie = cookies.find(
      (c) => c.name === "nixtla-preview-auth"
    );

    expect(previewCookie, "nixtla-preview-auth cookie should exist").toBeDefined();

    // The cookie value must NOT be the raw password
    expect(previewCookie!.value).not.toBe(PREVIEW_PASSWORD);

    // The value must be an HMAC token in the format: <timestamp>.<hex>
    expect(previewCookie!.value).toMatch(/^\d+\.[a-f0-9]+$/);

    // Path must be /
    expect(previewCookie!.path).toBe("/");
  });
});
