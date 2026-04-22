#!/usr/bin/env node
/**
 * Visual regression comparison script.
 *
 * Compares two directories of PNG screenshots (base vs PR branch), generates
 * highlighted diff images for changed sections, and writes a JSON report.
 *
 * Depends on: pixelmatch, pngjs (installed in the workflow step)
 *
 * Usage:
 *   node scripts/compare-screenshots.mjs \
 *     --base ./base-screenshots \
 *     --pr   ./pr-screenshots   \
 *     --out  ./diff-output
 *
 * Exit codes: 0 = no changes, 1 = changes found, 2 = error
 */

import fs from "fs";
import path from "path";
import { parseArgs } from "node:util";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pixelmatch = require("pixelmatch");
const { PNG } = require("pngjs");

const { values: argv } = parseArgs({
  options: {
    base:      { type: "string", default: "./base-screenshots" },
    pr:        { type: "string", default: "./pr-screenshots"   },
    out:       { type: "string", default: "./diff-output"      },
    // Minimum pixel-change ratio (0-100) to count a screenshot as "changed"
    threshold: { type: "string", default: "0.05" },
  },
});

const BASE_DIR  = path.resolve(argv.base);
const PR_DIR    = path.resolve(argv.pr);
const OUT_DIR   = path.resolve(argv.out);
const THRESHOLD = parseFloat(argv.threshold) / 100;

fs.mkdirSync(OUT_DIR, { recursive: true });

function listPngs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort();
}

function readPng(filePath) {
  return new Promise((resolve, reject) => {
    const png = new PNG();
    fs.createReadStream(filePath)
      .pipe(png)
      .on("parsed", function () {
        resolve(this);
      })
      .on("error", reject);
  });
}

async function compare(basePath, prPath, diffPath) {
  const [base, pr] = await Promise.all([readPng(basePath), readPng(prPath)]);

  // Resize smaller image to match larger (pad with white)
  const width  = Math.max(base.width,  pr.width);
  const height = Math.max(base.height, pr.height);

  function padded(img) {
    if (img.width === width && img.height === height) return img.data;
    const buf = Buffer.alloc(width * height * 4, 255); // white bg
    for (let y = 0; y < img.height; y++) {
      img.data.copy(buf, (y * width) * 4, (y * img.width) * 4, ((y + 1) * img.width) * 4);
    }
    return buf;
  }

  const baseData = padded(base);
  const prData   = padded(pr);
  const diffData = Buffer.alloc(width * height * 4);

  const diffPixels = pixelmatch(baseData, prData, diffData, width, height, {
    threshold: 0.1,        // per-pixel colour tolerance
    includeAA: false,      // ignore anti-aliasing differences
    diffColor: [255, 0, 0], // highlight diffs in red
    alpha: 0.3,
  });

  const totalPixels = width * height;
  const diffRatio   = diffPixels / totalPixels;

  if (diffRatio > 0) {
    const out = new PNG({ width, height });
    diffData.copy(out.data);
    await new Promise((resolve, reject) => {
      const buf = [];
      out.pack()
        .on("data", (d) => buf.push(d))
        .on("end", () => {
          fs.writeFileSync(diffPath, Buffer.concat(buf));
          resolve(undefined);
        })
        .on("error", reject);
    });
  }

  return { diffPixels, totalPixels, diffRatio };
}

async function main() {
  const baseFiles = new Set(listPngs(BASE_DIR));
  const prFiles   = new Set(listPngs(PR_DIR));

  const report = {
    changed:  /** @type {Array<{name:string,diffPercent:number,diffPixels:number,totalPixels:number,diffImage:string}>} */ ([]),
    unchanged: /** @type {string[]} */ ([]),
    newScreenshots:     /** @type {string[]} */ ([]),
    removedScreenshots: /** @type {string[]} */ ([]),
  };

  for (const f of prFiles)   if (!baseFiles.has(f)) report.newScreenshots.push(f);
  for (const f of baseFiles) if (!prFiles.has(f))   report.removedScreenshots.push(f);

  for (const f of baseFiles) {
    if (!prFiles.has(f)) continue;

    const basePath = path.join(BASE_DIR, f);
    const prPath   = path.join(PR_DIR, f);
    const diffPath = path.join(OUT_DIR, `diff-${f}`);
    const label    = f.replace(/\.png$/, "");

    process.stdout.write(`  ${label} ... `);

    try {
      const { diffRatio, diffPixels, totalPixels } = await compare(basePath, prPath, diffPath);
      const isChanged = diffRatio >= THRESHOLD;

      if (isChanged) {
        process.stdout.write(`CHANGED (${(diffRatio * 100).toFixed(2)}%)\n`);
        report.changed.push({
          name:        label,
          diffPercent: parseFloat((diffRatio * 100).toFixed(2)),
          diffPixels,
          totalPixels,
          diffImage:   path.relative(process.cwd(), diffPath),
        });
      } else {
        process.stdout.write(`ok\n`);
        report.unchanged.push(label);
      }
    } catch (err) {
      process.stdout.write(`ERROR: ${err.message}\n`);
    }
  }

  const reportPath = path.join(OUT_DIR, "report.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log(`\n── Result ──────────────────────────────────`);
  console.log(`  Changed  : ${report.changed.length}`);
  console.log(`  Unchanged: ${report.unchanged.length}`);
  console.log(`  New      : ${report.newScreenshots.length}`);
  console.log(`  Removed  : ${report.removedScreenshots.length}`);

  process.exit(report.changed.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
