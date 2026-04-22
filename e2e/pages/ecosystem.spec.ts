import { test, expect } from "../fixtures/base";

test("ecosystem page loads with sections", async ({ page }) => {
  const response = await page.goto("/ecosystem", { waitUntil: "domcontentloaded" });

  await test.step("returns 200", () => {
    expect(response?.status()).toBe(200);
  });

  await test.step("title correct", async () => {
    await expect(page).toHaveTitle(/Ecosystem|Nixtla/i);
  });

  await test.step("hero heading visible", async () => {
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  await test.step("community content visible", async () => {
    const community = page.getByText(/community|open source|users/i).first();
    await expect(community).toBeVisible();
  });
});
