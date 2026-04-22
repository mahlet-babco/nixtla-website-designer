import { test, expect } from "../fixtures/base";

const VIEWPORTS = {
  mobile: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 720 },
} as const;

const PAGES = ["/company", "/industries", "/book-a-call"];

for (const [viewport, size] of Object.entries(VIEWPORTS)) {
  test(`pages render without overflow at ${viewport} (${size.width}x${size.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(size);

    for (const path of PAGES) {
      await test.step(`${path} at ${viewport}`, async () => {
        const response = await page.goto(path, {
          waitUntil: "domcontentloaded",
        });

        expect
          .soft(response?.status(), `${path} returned error`)
          .toBeLessThan(500);

        // Check no horizontal overflow
        const hasOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth
        );
        expect
          .soft(hasOverflow, `${path} has horizontal overflow at ${viewport}`)
          .toBe(false);

        // H1 heading should exist (use :visible to skip hidden sheet h1)
        const h1 = page.locator("h1:visible").first();
        await expect(h1).toBeVisible({ timeout: 10_000 });
      });
    }
  });
}
