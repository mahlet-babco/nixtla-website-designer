import { test, expect } from "../fixtures/base";

test("company page loads with all sections", async ({ page }) => {
  const response = await page.goto("/company", { waitUntil: "domcontentloaded" });

  await test.step("returns 200", () => {
    expect(response?.status()).toBe(200);
  });

  await test.step("title is correct", async () => {
    await expect(page).toHaveTitle(/Company|Nixtla/i);
  });

  await test.step("h1 is visible", async () => {
    await expect(page.locator("h1:visible").first()).toBeVisible();
  });

  await test.step("who we are section", async () => {
    await expect(page.getByText(/who we are/i)).toBeVisible();
  });

  await test.step("investors section", async () => {
    await expect(page.getByText("Industry Leading Partners")).toBeVisible();
  });

  await test.step("careers section", async () => {
    await expect(page.getByRole("heading", { name: "Careers" }).first()).toBeVisible();
  });
});
