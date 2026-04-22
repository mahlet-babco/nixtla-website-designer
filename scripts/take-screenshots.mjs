#!/usr/bin/env node
/**
 * Screenshot capture script for visual regression CI.
 *
 * Launches a Playwright browser, navigates to every marketing page at
 * mobile / tablet / desktop viewports in light + dark mode, and takes
 * section-level screenshots by clipping to each <section> element.
 *
 * Usage:
 *   node scripts/take-screenshots.mjs --output ./screenshots --base-url http://localhost:3000
 *
 * Produces files like:
 *   screenshots/homepage-hero-desktop-light.png
 *   screenshots/homepage-logos-mobile-dark.png
 */

import fs from "fs";
import path from "path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const { values: argv } = parseArgs({
  options: {
    output:   { type: "string", default: "./screenshots" },
    "base-url": { type: "string", default: "http://localhost:3000" },
  },
});

const OUT_DIR  = path.resolve(argv.output);
const BASE_URL = argv["base-url"].replace(/\/$/, "");

fs.mkdirSync(OUT_DIR, { recursive: true });

const PAGES = [
  { name: "homepage",   path: "/"                         },
  { name: "blog",       path: "/blog"                     },
  { name: "company",    path: "/company"                  },
  { name: "ecosystem",  path: "/ecosystem"                },
  { name: "energy",     path: "/industries/energy"        },
  { name: "financial",  path: "/industries/financial-markets" },
  { name: "supply-chain", path: "/industries/supply-chain" },
  { name: "ambassadors",  path: "/ambassadors"            },
  { name: "researchers",  path: "/researchers-and-students" },
];

const VIEWPORTS = [
  { label: "mobile",  width: 390,  height: 844  },
  { label: "tablet",  width: 768,  height: 1024 },
  { label: "desktop", width: 1280, height: 900  },
];

const THEMES = ["light", "dark"];

/** Sanitise a string for use as a filename segment. */
const slug = (s) => s.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();

async function capturePageSections(page, pageName, viewportLabel, theme) {
  // Let lazy-loaded content settle
  await page.waitForTimeout(800);

  // Get all <section> elements on the page
  const sections = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll("section, [data-section]"));
    return els.map((el, idx) => {
      const r = el.getBoundingClientRect();
      const scrollY = window.scrollY;
      return {
        idx,
        label: el.getAttribute("data-section") ||
               el.querySelector("h1,h2,h3")?.textContent?.trim().slice(0, 30) ||
               `section-${idx}`,
        x:      Math.max(0, r.left),
        y:      Math.max(0, r.top + scrollY),
        width:  r.width,
        height: r.height,
      };
    }).filter((s) => s.width > 0 && s.height > 10);
  });

  if (sections.length === 0) {
    // Fallback: full-page screenshot
    const fname = `${pageName}-fullpage-${viewportLabel}-${theme}.png`;
    await page.screenshot({ path: path.join(OUT_DIR, fname), fullPage: true });
    return;
  }

  for (const s of sections) {
    const name = slug(s.label) || `section-${s.idx}`;
    const fname = `${pageName}-${name}-${viewportLabel}-${theme}.png`;

    // Scroll the section into view then screenshot it
    await page.evaluate((y) => window.scrollTo(0, Math.max(0, y - 50)), s.y);
    await page.waitForTimeout(150);

    // Re-query bounding box after scroll (position may shift due to sticky elements)
    const box = await page.evaluate((idx) => {
      const els = Array.from(document.querySelectorAll("section, [data-section]"));
      const el = els[idx];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: r.width, height: Math.max(1, r.height) };
    }, s.idx);

    if (!box || box.height < 10) continue;

    try {
      await page.screenshot({
        path: path.join(OUT_DIR, fname),
        clip: { x: box.x, y: box.y, width: Math.min(box.width, 2000), height: Math.min(box.height, 5000) },
      });
    } catch {
      // Skip sections that can't be clipped (e.g. 0-height collapsed sections)
    }
  }
}

async function main() {
  const browser = await chromium.launch();
  let total = 0;

  try {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport:          { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });

      for (const theme of THEMES) {
        for (const pg of PAGES) {
          const page = await context.newPage();

          try {
            const url = `${BASE_URL}${pg.path}`;
            process.stdout.write(`  ${pg.name} / ${vp.label} / ${theme} ... `);

            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15_000 });

            if (theme === "dark") {
              await page.evaluate(() => {
                document.documentElement.classList.add("dark");
                document.documentElement.setAttribute("data-theme", "dark");
              });
            }

            await capturePageSections(page, pg.name, vp.label, theme);
            total++;
            process.stdout.write("✓\n");
          } catch (err) {
            process.stdout.write(`✗ ${err.message}\n`);
          } finally {
            await page.close();
          }
        }
      }

      await context.close();
    }
  } finally {
    await browser.close();
  }

  const files = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith(".png"));
  console.log(`\n✓ Captured ${files.length} section screenshots across ${total} page/viewport/theme combinations`);
  console.log(`  Output: ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
