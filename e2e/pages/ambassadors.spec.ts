import { test, expect } from "../fixtures/base";

test("ambassadors page loads with all sections", async ({ page }) => {
  await page.goto("/ambassadors", { waitUntil: "domcontentloaded" });

  await test.step("title is correct", async () => {
    await expect(page).toHaveTitle(/Ambassador|Nixtla/i);
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  await test.step("benefits section visible", async () => {
    await expect(page.getByText("What will you get?")).toBeVisible();
  });

  await test.step("apply section visible", async () => {
    await expect(page.getByText("Are you in?")).toBeVisible();
  });

  await test.step("FAQ section visible", async () => {
    const faq = page.getByText("What are the acceptance criteria?");
    await faq.scrollIntoViewIfNeeded();
    await expect(faq).toBeVisible();
  });
});
