import { test, expect } from "../fixtures/base";

/**
 * All tests that navigate to "/" are grouped here so they run sequentially
 * in one file (fullyParallel: false), avoiding concurrent homepage requests
 * that overwhelm the Turbopack dev server.
 */

test("navbar, footer, announcement bar, theme, and waitlist on homepage", async ({ page }) => {
  // This test makes multiple navigations (/, /?waitlistSheet=true) and
  // interacts with hydrated components. Under concurrent Turbopack load
  // the default 60s is insufficient.
  test.setTimeout(120_000);
  await page.goto("/", { waitUntil: "domcontentloaded" });

  // ── Navbar ──
  await test.step("navbar logo visible", async () => {
    const logo = page.locator("nav img[alt*='nixtla' i]").first();
    await expect(logo).toBeVisible();
  });

  await test.step("CTA button visible", async () => {
    const cta = page.locator("nav").getByLabel(/free trial|dashboard/i).first();
    await expect(cta).toBeVisible();
  });

  // ── Announcement bar ──
  await test.step("announcement bar visible", async () => {
    const banner = page.getByText("Nixtla Enterprise now offers");
    await expect(banner.first()).toBeVisible();
  });

  // ── Waitlist sheet (via announcement bar) ──
  await test.step("waitlist button exists in announcement bar", async () => {
    const waitlistBtn = page.locator("button").filter({ hasText: /waitlist/i }).first();
    await expect(waitlistBtn).toBeVisible({ timeout: 15_000 });
  });

  await test.step("waitlist sheet opens via query param", async () => {
    // Navigate with the query param directly — the button's onClick uses
    // router.replace() which is unreliable under heavy dev server load.
    // This verifies WaitlistSheet reacts to the param correctly.
    await page.goto("/?waitlistSheet=true", { waitUntil: "domcontentloaded" });
    // Use aria-hidden='false' to skip the cookie banner's hidden dialog
    const sheet = page.locator("[role='dialog'][aria-hidden='false']");
    await expect(sheet.first()).toBeVisible({ timeout: 15_000 });
  });

  await test.step("waitlist sheet closes on Escape", async () => {
    await page.keyboard.press("Escape");
    const sheet = page.locator("[role='dialog'][aria-hidden='false']");
    await expect(sheet).toHaveCount(0, { timeout: 5_000 });
  });

  // ── Theme toggle ──
  await test.step("html has theme class", async () => {
    const className = await page.locator("html").getAttribute("class");
    expect(className).toMatch(/light|dark/);
  });

  await test.step("theme toggle changes theme", async () => {
    const html = page.locator("html");
    const initialClass = await html.getAttribute("class");
    const initialTheme = initialClass?.includes("dark") ? "dark" : "light";

    const footer = page.locator("footer");
    await footer.scrollIntoViewIfNeeded();
    const toggle = page.locator("button").filter({ hasText: /Toggle theme/i }).last();
    await toggle.click();

    const expected = initialTheme === "dark" ? "light" : "dark";
    await expect(html).toHaveClass(new RegExp(expected));
  });

  // ── Footer ──
  await test.step("footer visible with GitHub link", async () => {
    const footer = page.locator("footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeVisible();
    await expect(footer.locator("a[href*='github.com']").first()).toBeVisible();
    await expect(footer.getByText("Enterprise").first()).toBeVisible();
  });
});

test("theme persists across navigation", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const html = page.locator("html");

  // Toggle theme
  const footer = page.locator("footer");
  await footer.scrollIntoViewIfNeeded();
  const toggle = page.locator("button").filter({ hasText: /Toggle theme/i }).last();
  await toggle.click();

  const themeAfterToggle = await html.getAttribute("class");
  const currentTheme = themeAfterToggle?.includes("dark") ? "dark" : "light";

  // Navigate away
  await page.goto("/company", { waitUntil: "domcontentloaded" });
  const themeAfterNav = await page.locator("html").getAttribute("class");
  const navTheme = themeAfterNav?.includes("dark") ? "dark" : "light";
  expect(navTheme).toBe(currentTheme);
});

test("mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await test.step("hamburger menu visible", async () => {
    const hamburger = page.getByLabel(/open menu/i);
    await expect(hamburger).toBeVisible();
  });

  await test.step("mobile menu opens and shows links", async () => {
    const hamburger = page.getByLabel(/open menu/i);
    await hamburger.click();
    const companyLink = page.locator("a[href='/company']");
    await expect(companyLink.last()).toBeVisible({ timeout: 5_000 });
  });
});
