/**
 * Asset Integrity Tests
 *
 * Validates that static assets in /public are well-formed:
 * - SVG files contain actual SVG markup (not renamed PNGs/JPEGs/etc.)
 * - Referenced images in source code point to files that exist
 * - Success story data files reference valid image paths
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync, existsSync } from "fs";
import { join, extname, relative } from "path";

const PUBLIC_DIR = join(__dirname, "../../public");
const SRC_DIR = join(__dirname, "..");

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Recursively collect files matching a predicate. */
function collectFiles(
  dir: string,
  predicate: (path: string) => boolean,
): string[] {
  const results: string[] = [];
  if (!existsSync(dir)) return results;
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      if (entry === "node_modules" || entry === ".next" || entry === ".git")
        continue;
      results.push(...collectFiles(fullPath, predicate));
    } else if (predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

/** Collect all .svg files under public/ */
function collectSvgFiles(): string[] {
  return collectFiles(PUBLIC_DIR, (p) => extname(p).toLowerCase() === ".svg");
}

/** Binary file magic bytes for common image formats */
const BINARY_SIGNATURES: { name: string; bytes: number[] }[] = [
  { name: "PNG", bytes: [0x89, 0x50, 0x4e, 0x47] }, // \x89PNG
  { name: "JPEG", bytes: [0xff, 0xd8, 0xff] },
  { name: "GIF", bytes: [0x47, 0x49, 0x46] }, // GIF
  { name: "WebP", bytes: [0x52, 0x49, 0x46, 0x46] }, // RIFF (WebP)
  { name: "BMP", bytes: [0x42, 0x4d] }, // BM
  { name: "ICO", bytes: [0x00, 0x00, 0x01, 0x00] },
  { name: "TIFF (LE)", bytes: [0x49, 0x49, 0x2a, 0x00] },
  { name: "TIFF (BE)", bytes: [0x4d, 0x4d, 0x00, 0x2a] },
];

function detectBinaryFormat(buffer: Buffer): string | null {
  for (const sig of BINARY_SIGNATURES) {
    if (buffer.length >= sig.bytes.length) {
      const match = sig.bytes.every((b, i) => buffer[i] === b);
      if (match) return sig.name;
    }
  }
  return null;
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe("Asset Integrity", () => {
  describe("SVG files are valid SVG markup", () => {
    const svgFiles = collectSvgFiles();

    it("should find SVG files to validate", () => {
      expect(svgFiles.length).toBeGreaterThan(0);
    });

    it.each(
      svgFiles.map((f) => [relative(PUBLIC_DIR, f), f] as [string, string]),
    )("public/%s should be actual SVG, not a renamed binary", (rel, fullPath) => {
      const buffer = readFileSync(fullPath);

      // Check for binary image magic bytes
      const binaryFormat = detectBinaryFormat(buffer);
      expect(binaryFormat).toBeNull();

      // The file should contain valid XML/SVG markup
      const content = buffer.toString("utf-8").trim();

      // Must contain <svg somewhere (with or without XML declaration)
      const hasSvgTag = /<svg[\s>]/i.test(content);
      expect(hasSvgTag).toBe(true);
    });
  });

  describe("Success story image references exist", () => {
    const storiesDir = join(SRC_DIR, "modules/success-stories/stories");

    it("should validate all story image paths point to existing files", () => {
      if (!existsSync(storiesDir)) return;

      const storyFiles = collectFiles(storiesDir, (p) =>
        [".ts", ".tsx", ".js", ".jsx"].includes(extname(p).toLowerCase()),
      );

      const imagePathRegex =
        /["'](\/(img|customer-stories|public)\/[^"']+\.(jpg|jpeg|png|webp|svg|gif))["']/gi;

      const missing: string[] = [];

      for (const file of storyFiles) {
        const content = readFileSync(file, "utf-8");
        let match: RegExpExecArray | null;
        while ((match = imagePathRegex.exec(content)) !== null) {
          const imgPath = match[1];
          const fullPath = join(PUBLIC_DIR, imgPath);
          if (!existsSync(fullPath)) {
            missing.push(
              `${relative(SRC_DIR, file)}: ${imgPath} does not exist in public/`,
            );
          }
        }
      }

      expect(missing).toEqual([]);
    });
  });

  describe("CSP-related: no external stylesheet loads in hooks/components", () => {
    it("should not load stylesheets from CDN domains that are not in CSP", () => {
      const sourceFiles = collectFiles(SRC_DIR, (p) =>
        [".ts", ".tsx", ".js", ".jsx"].includes(extname(p).toLowerCase()),
      );

      // Known CDN domains that should NOT appear as stylesheet sources
      // (we self-host these assets instead)
      const blockedCdnPatterns = [
        /cdnjs\.cloudflare\.com/,
        /cdn\.jsdelivr\.net/,
        /fonts\.cdnfonts\.com/,
      ];

      // Pattern: dynamically creating <link> elements with href to CDN
      const linkHrefRegex =
        /(?:\.href\s*=|href:\s*).*?['"`](https?:\/\/[^'"`]+\.css)['"`]/g;

      const violations: string[] = [];

      for (const file of sourceFiles) {
        const content = readFileSync(file, "utf-8");
        let match: RegExpExecArray | null;
        while ((match = linkHrefRegex.exec(content)) !== null) {
          const url = match[1];
          for (const pattern of blockedCdnPatterns) {
            if (pattern.test(url)) {
              violations.push(
                `${relative(SRC_DIR, file)}: loads external CSS from ${url} — should be self-hosted`,
              );
            }
          }
        }
      }

      expect(violations).toEqual([]);
    });
  });
});
