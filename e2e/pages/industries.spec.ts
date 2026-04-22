import { test, expect } from "../fixtures/base";

test("industries listing page", async ({ page }) => {
  const response = await page.goto("/industries", { waitUntil: "domcontentloaded" });

  await test.step("returns 200", () => {
    expect(response?.status()).toBe(200);
  });

  await test.step("heading visible", async () => {
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  await test.step("industry cards rendered", async () => {
    const links = page.locator("a[href*='/industries/']");
    expect(await links.count()).toBeGreaterThanOrEqual(3);
  });
});

test("industry sub-pages load", async ({ request }) => {
  const subPages = ["/industries/energy", "/industries/supply-chain", "/industries/financial-markets"];

  const responses = await Promise.all(
    subPages.map(async (path) => {
      const res = await request.get(path);
      return { path, status: res.status() };
    })
  );

  for (const { path, status } of responses) {
    expect.soft(status, `${path} returned ${status}`).toBe(200);
  }
});
