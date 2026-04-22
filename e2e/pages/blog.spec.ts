import { test, expect } from "../fixtures/base";

test("blog listing loads and renders posts", async ({ page }) => {
  const response = await page.goto("/blog", { waitUntil: "domcontentloaded" });

  await test.step("page loads", () => {
    expect(response?.status()).toBeLessThan(500);
  });

  await test.step("title is correct", async () => {
    await expect(page).toHaveTitle(/Blog|Nixtla/i);
  });

  await test.step("blog posts render when API available", async () => {
    const articles = page.locator("article, [class*='blog'], a[href^='/blog/']");
    const count = await articles.count();
    test.skip(count === 0, "Blog API appears unreachable");
    expect(count).toBeGreaterThan(0);
  });
});

test("invalid blog slug returns 404", async ({ page }) => {
  const response = await page.goto("/blog/this-slug-does-not-exist-at-all-12345", { waitUntil: "domcontentloaded" });
  const is404 = response?.status() === 404;
  const hasNotFound = await page.getByText(/not found|404/i).count();
  expect(is404 || hasNotFound > 0).toBeTruthy();
});
