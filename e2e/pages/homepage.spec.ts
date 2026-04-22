import { test, expect } from "../fixtures/base";

test("homepage loads with all sections, SEO, and accessibility", async ({ page }) => {
  const response = await page.goto("/", { waitUntil: "domcontentloaded" });

  await test.step("returns 200", () => {
    expect(response?.status()).toBe(200);
  });

  await test.step("title contains Nixtla", async () => {
    await expect(page).toHaveTitle(/Nixtla/i);
  });

  await test.step("html has lang attribute", async () => {
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  await test.step("has meta description", async () => {
    const desc = page.locator('meta[name="description"]');
    await expect(desc).toHaveAttribute("content", /.+/);
  });

  await test.step("has OG tags", async () => {
    const ogTitle = page.locator('meta[property="og:title"]');
    const ogDesc = page.locator('meta[property="og:description"]');
    await expect(ogTitle).toHaveAttribute("content", /.+/);
    await expect(ogDesc).toHaveAttribute("content", /.+/);
  });

  await test.step("hero h1 is visible", async () => {
    const h1 = page.locator("h1:visible").first();
    await expect(h1).toBeVisible();
  });

  await test.step("images render", async () => {
    await expect(page.getByRole("img").first()).toBeVisible();
  });

  await test.step("nav buttons have accessible names", async () => {
    const buttons = page.locator("nav button");
    const count = await buttons.count();
    for (let i = 0; i < count; i++) {
      const btn = buttons.nth(i);
      const ariaLabel = await btn.getAttribute("aria-label");
      const text = await btn.textContent();
      expect(ariaLabel || text?.trim()).toBeTruthy();
    }
  });

  await test.step("images have alt text", async () => {
    const images = page.locator("img");
    const count = await images.count();
    const toCheck = Math.min(count, 10);
    let missing = 0;
    for (let i = 0; i < toCheck; i++) {
      const alt = await images.nth(i).getAttribute("alt");
      if (alt === null || alt === undefined) missing++;
    }
    expect(missing).toBeLessThanOrEqual(2);
  });

  await test.step("stats section visible", async () => {
    const stats = page.getByText("Real outcomes delivered to customers");
    await expect(stats).toBeVisible();
  });

  await test.step("models section visible", async () => {
    const section = page.getByText("Nixtla Artificial Intelligence");
    await expect(section).toBeVisible();
  });

  await test.step("success stories section visible", async () => {
    // "Success Stories" text appears in navbar dropdown (hidden) and in the page section
    // Use getByRole heading to target the visible section heading
    const section = page.getByRole("heading", { name: /success stories/i }).first();
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();
  });

  await test.step("pricing section visible", async () => {
    const section = page.getByText(/pricing|plan|enterprise/i).first();
    await expect(section).toBeVisible();
  });
});
