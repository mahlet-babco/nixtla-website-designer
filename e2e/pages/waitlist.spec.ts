import { test, expect } from "../fixtures/base";

test("waitlist pages load", async ({ request }) => {
  const pages = ["/timegpt-2-waitlist", "/genai-waitlist"];

  const responses = await Promise.all(
    pages.map(async (path) => {
      const res = await request.get(path);
      return { path, status: res.status() };
    })
  );

  for (const { path, status } of responses) {
    expect.soft(status, `${path}`).toBe(200);
  }
});

test("book-a-call page loads with heading", async ({ page }) => {
  const response = await page.goto("/book-a-call", { waitUntil: "domcontentloaded" });

  await test.step("returns 200", () => {
    expect(response?.status()).toBe(200);
  });

  await test.step("heading visible", async () => {
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  await test.step("page content visible", async () => {
    await expect(page.locator("#main-content")).toBeVisible();
  });
});
