import { test, expect, SUCCESS_STORY_SLUGS } from "../fixtures/base";

test("success stories listing page", async ({ page }) => {
  await page.goto("/success-stories", { waitUntil: "domcontentloaded" });

  await test.step("heading visible", async () => {
    await expect(page.getByText("Client Success Stories")).toBeVisible();
  });

  await test.step("story cards rendered", async () => {
    const cards = page.locator("a[href^='/success-stories/']");
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(10);
  });
});

test("success story detail pages load", async ({ request }) => {
  // Use API requests instead of page navigation for speed
  const responses = await Promise.all(
    SUCCESS_STORY_SLUGS.map(async (slug) => {
      const res = await request.get(`/success-stories/${slug}`);
      return { slug, status: res.status() };
    })
  );

  for (const { slug, status } of responses) {
    expect
      .soft(status, `${slug} returned ${status}`)
      .toBeLessThan(500);
  }
});

test("invalid success story slug returns 404", async ({ page }) => {
  const response = await page.goto("/success-stories/nonexistent-story-12345", { waitUntil: "domcontentloaded" });
  const status = response?.status() ?? 0;
  const hasNotFound = await page.getByText(/not found|404/i).count();
  expect(status === 404 || hasNotFound > 0).toBeTruthy();
});
