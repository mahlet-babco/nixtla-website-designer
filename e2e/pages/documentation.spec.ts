import { test, expect } from "../fixtures/base";

/**
 * Documentation pipeline is disabled — all /documentation/* routes return 404.
 * See DOCS_PIPELINE.md to re-enable. When re-enabled, update these tests
 * to expect 200 and verify sidebar, content, and nav behavior.
 */

test("documentation index returns 404", async ({ page }) => {
  const response = await page.goto("/documentation", { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(404);
});

test("documentation library page returns 404", async ({ page }) => {
  const response = await page.goto("/documentation/timegpt", { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(404);
});

test("documentation slug page returns 404", async ({ page }) => {
  const response = await page.goto("/documentation/timegpt/about/key-concepts", { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(404);
});
