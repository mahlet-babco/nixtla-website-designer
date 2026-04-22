import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const PAGES = [
  { name: "homepage", path: "/" },
  { name: "blog", path: "/blog" },
  { name: "company", path: "/company" },
  { name: "ecosystem", path: "/ecosystem" },
  { name: "energy", path: "/industries/energy" },
  { name: "financial-markets", path: "/industries/financial-markets" },
  { name: "supply-chain", path: "/industries/supply-chain" },
  { name: "ambassadors", path: "/ambassadors" },
  { name: "researchers-and-students", path: "/researchers-and-students" },
  { name: "brand-kit", path: "/brand-kit" },
] as const;

const VIEWPORTS = [
  { label: "desktop", width: 1280, height: 800 },
  { label: "tablet", width: 768, height: 1024 },
  { label: "mobile", width: 375, height: 812 },
] as const;

const THEMES = ["light", "dark"] as const;

const MAX_DIFF_PIXEL_RATIO = 0.02;

const SNAPSHOTS_DIR = path.join(__dirname, "snapshots.spec.ts-snapshots");

function baselineExists(snapshotName: string): boolean {
  // Playwright appends a platform suffix (e.g. -linux, -darwin, -win32) to snapshot
  // filenames, so "homepage-desktop-light.png" becomes "homepage-desktop-light-linux.png".
  // Check for the exact name first, then fall back to any platform-suffixed variant.
  if (fs.existsSync(path.join(SNAPSHOTS_DIR, snapshotName))) return true;
  if (!fs.existsSync(SNAPSHOTS_DIR)) return false;
  const base = snapshotName.replace(/\.png$/, "");
  return fs
    .readdirSync(SNAPSHOTS_DIR)
    .some((f) => f.startsWith(base + "-") && f.endsWith(".png"));
}

async function captureSnapshot(
  page: import("@playwright/test").Page,
  opts: {
    pagePath: string;
    pageName: string;
    viewport: (typeof VIEWPORTS)[number];
    theme: (typeof THEMES)[number];
  },
) {
  const { pagePath, pageName, viewport, theme } = opts;

  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.goto(pagePath, { waitUntil: "load", timeout: 60_000 });

  // Wait for images and fonts to fully load
  await page.waitForLoadState("networkidle");

  // Wait for images and fonts to fully load
  await page.waitForLoadState("networkidle");

  if (theme === "dark") {
    await page.evaluate(() => document.documentElement.classList.add("dark"));
  } else {
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
  }

  // Suppress all animations and transitions so screenshots are deterministic
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
      }
    `,
  });

  // Brief pause for theme class + style injection to settle
  await page.waitForTimeout(500);

  const snapshotName = `${pageName}-${viewport.label}-${theme}.png`;

  await expect(page).toHaveScreenshot(snapshotName, {
    fullPage: true,
    maxDiffPixelRatio: MAX_DIFF_PIXEL_RATIO,
    // Mask elements that are inherently dynamic and would cause false positives
    mask: [
      page.locator("[data-testid='timestamp']"),
      page.locator("[aria-live='polite']"),
      page.locator(".animate-pulse"),
      page.locator("video"),
      page.locator("iframe"),
    ],
    timeout: 30_000,
  });
}

for (const pageEntry of PAGES) {
  test.describe(`Visual: ${pageEntry.name}`, () => {
    for (const viewport of VIEWPORTS) {
      for (const theme of THEMES) {
        const snapshotName = `${pageEntry.name}-${viewport.label}-${theme}.png`;

        test(`${viewport.label} - ${theme}`, async ({ page }) => {
          if (!baselineExists(snapshotName)) {
            test.skip(
              true,
              `Baseline snapshot "${snapshotName}" not found. ` +
                `Generate baselines from production: ` +
                `BASELINE_URL=https://www.nixtla.io bunx playwright test --config playwright.visual.config.ts --update-snapshots`,
            );
          }

          await captureSnapshot(page, {
            pagePath: pageEntry.path,
            pageName: pageEntry.name,
            viewport,
            theme,
          });
        });
      }
    }
  });
}
