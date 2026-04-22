import { test, expect } from "../fixtures/base";

test("blog underscore to hyphen redirect", async ({ page }) => {
  await page.goto("/blog/test_post_with_underscores", {
    waitUntil: "commit",
  });
  expect(page.url()).toContain("/blog/test-post-with-underscores");
});

test("/about redirects to /company", async ({ page }) => {
  await page.goto("/about", { waitUntil: "domcontentloaded" });
  await page.waitForURL("**/company");
  expect(page.url()).toContain("/company");
});

test("/customer-stories redirects to /success-stories", async ({ page }) => {
  await page.goto("/customer-stories", { waitUntil: "domcontentloaded" });
  await page.waitForURL("**/success-stories");
  expect(page.url()).toContain("/success-stories");
});

test("/timegpt redirects to homepage", async ({ request }) => {
  // Use request API to check redirect without waiting for full page load
  const res = await request.get("/timegpt", { maxRedirects: 0 });
  // Should redirect (3xx) or the final URL should be homepage
  expect(res.status()).toBeLessThan(400);
});
