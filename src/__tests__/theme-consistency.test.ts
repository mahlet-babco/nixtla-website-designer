/**
 * Theme Consistency Tests
 *
 * These tests scan the codebase to ensure components follow the design system
 * and avoid hardcoded Tailwind color classes when semantic utilities exist.
 *
 * The goal is NOT to ban all raw Tailwind—only to flag patterns that have
 * semantic alternatives defined in globals.css.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "fs";
import { join, relative, extname } from "path";

// ── Helpers ──────────────────────────────────────────────────────────────────

const SRC_DIR = join(__dirname, "..");
const COMPONENT_EXTENSIONS = new Set([".tsx", ".jsx", ".ts", ".js"]);

/** Recursively collect files matching the given extensions. */
function collectFiles(dir: string, extensions: Set<string>): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      // Skip test directories, node_modules, generated content
      if (
        entry === "__tests__" ||
        entry === "node_modules" ||
        entry === ".next"
      )
        continue;
      results.push(...collectFiles(fullPath, extensions));
    } else if (extensions.has(extname(entry))) {
      results.push(fullPath);
    }
  }
  return results;
}

/** Read a file and return its content with path info. */
function readComponent(filePath: string) {
  const content = readFileSync(filePath, "utf-8");
  const rel = relative(SRC_DIR, filePath);
  return { path: rel, content, lines: content.split("\n") };
}

// ── Allowlists ───────────────────────────────────────────────────────────────

/**
 * Files that are allowed to use raw color classes because they are
 * decorative / data-viz / terminal simulations where semantic classes
 * don't apply.
 */
const RAW_COLOR_ALLOWLIST = [
  // Terminal/code simulations — intentionally use non-theme colors
  "modules/sales/demos/terminal-demo-magic.tsx",
  "modules/marketing/nixtla-terminal.tsx",
  // Ecosystem graph — language-specific colors, data viz
  "modules/ecosystem/nodes/repository-node.tsx",
  "modules/ecosystem/nodes/organization-node.tsx",
  "modules/ecosystem/ecosystem-flow.tsx",
  "modules/ecosystem/featured-job-slider.tsx",
  // Blog charts — data visualization colors
  "modules/blog-charts/",
  // Dashboard — amber warning colors for key expiry
  "modules/dashboard/create-key-dialog.tsx",
  // AI elements — status color indicators
  "components/ai-elements/web-preview.tsx",
  "components/ai-elements/connection.tsx",
  "components/ai-elements/shimmer.tsx",
  // Google OAuth button — brand colors
  "modules/dashboard/login-form.tsx",
  // UI primitives — internal to the design system
  "components/ui/chart.tsx",
  "components/ui/dot-pattern.tsx",
  "components/ui/hero-video-dialog.tsx",
  // API status badge — semantic status colors by design
  "shared/components/api-status-badge.tsx",
];

function isAllowlisted(relPath: string): boolean {
  return RAW_COLOR_ALLOWLIST.some(
    (pattern) => relPath.includes(pattern) || relPath.startsWith(pattern)
  );
}

// ── Patterns to flag ─────────────────────────────────────────────────────────

/**
 * Patterns where a semantic utility should be used instead.
 * Each entry: [regex, suggestion, description]
 */
const SEMANTIC_REPLACEMENTS: Array<[RegExp, string, string]> = [
  [
    /\btext-green-[56]00\b/,
    "text-success",
    "Use `text-success` for success text instead of raw green",
  ],
  [
    /\btext-red-[56]00\b/,
    "text-error",
    "Use `text-error` for error text instead of raw red",
  ],
  [
    /\bbg-white\s+dark:bg-zinc-900\b/,
    "bg-surface",
    "Use `bg-surface` for elevated surfaces instead of bg-white dark:bg-zinc-900",
  ],
  [
    /\bborder-l-4\s+border-blue-500\s+bg-blue-50\b/,
    "callout-info",
    "Use `callout-info` for info callouts",
  ],
  [
    /\bborder-l-4\s+border-yellow-500\s+bg-yellow-50\b/,
    "callout-warning",
    "Use `callout-warning` for warning callouts",
  ],
  [
    /\bborder-l-4\s+border-green-500\s+bg-green-50\b/,
    "callout-tip",
    "Use `callout-tip` for tip callouts",
  ],
  [
    /\bh-2\.5\s+w-2\.5\s+rounded-full\s+bg-red-400\/60\b/,
    "dot-close",
    "Use `dot-close` for window close dots",
  ],
  [
    /\bh-2\.5\s+w-2\.5\s+rounded-full\s+bg-yellow-400\/60\b/,
    "dot-minimize",
    "Use `dot-minimize` for window minimize dots",
  ],
  [
    /\bh-2\.5\s+w-2\.5\s+rounded-full\s+bg-green-400\/60\b/,
    "dot-maximize",
    "Use `dot-maximize` for window maximize dots",
  ],
];

/**
 * Raw Tailwind color classes that should generally be avoided in
 * non-allowlisted files. We check for any `text-<color>-<shade>` or
 * `bg-<color>-<shade>` that isn't a theme color.
 */
const RAW_COLOR_PATTERN =
  /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|purple|pink|indigo|teal|cyan|gray|grey|slate|zinc|neutral|stone|amber|lime|emerald|sky|violet|fuchsia|rose)-\d{2,3}\b/g;

// Colors that map to theme tokens are fine
const THEME_COLOR_CLASSES = new Set([
  // These use theme CSS vars
  "bg-canvas",
  "bg-surface",
  "bg-alt",
  "bg-accent",
  "bg-destructive",
  "bg-border",
  "bg-brand",
  "text-ink",
  "text-ink-muted",
  "text-accent",
  "text-destructive",
  "text-brand",
  "border-border",
  "border-input-border",
]);

// ── Tests ────────────────────────────────────────────────────────────────────

describe("Theme Consistency", () => {
  const componentFiles = collectFiles(SRC_DIR, COMPONENT_EXTENSIONS).filter(
    (f) => !f.includes("__tests__")
  );

  it("should find component files to audit", () => {
    expect(componentFiles.length).toBeGreaterThan(50);
  });

  it("should not use raw success/error colors where semantic utilities exist", () => {
    const violations: string[] = [];

    for (const filePath of componentFiles) {
      const { path: rel, content } = readComponent(filePath);
      if (isAllowlisted(rel)) continue;

      for (const [pattern, replacement, message] of SEMANTIC_REPLACEMENTS) {
        if (pattern.test(content)) {
          // Find the specific line numbers
          const lines = content.split("\n");
          lines.forEach((line, i) => {
            if (pattern.test(line)) {
              violations.push(
                `${rel}:${i + 1} — ${message} (use \`${replacement}\`)`
              );
            }
          });
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("should limit raw Tailwind color classes in non-allowlisted files", () => {
    const fileViolationCounts: Array<{
      file: string;
      count: number;
      examples: string[];
    }> = [];

    // Threshold: allow up to 5 raw color classes per non-allowlisted file
    // This accounts for edge cases (warnings, status indicators) where a
    // semantic class hasn't been defined yet.
    const MAX_RAW_COLORS_PER_FILE = 5;

    for (const filePath of componentFiles) {
      const { path: rel, content } = readComponent(filePath);
      if (isAllowlisted(rel)) continue;

      const matches = content.match(RAW_COLOR_PATTERN) || [];
      // Filter out matches that are inside globals.css utility definitions or comments
      const filtered = matches.filter((m) => !THEME_COLOR_CLASSES.has(m));

      if (filtered.length > MAX_RAW_COLORS_PER_FILE) {
        fileViolationCounts.push({
          file: rel,
          count: filtered.length,
          examples: [...new Set(filtered)].slice(0, 5),
        });
      }
    }

    if (fileViolationCounts.length > 0) {
      const report = fileViolationCounts
        .map(
          (v) =>
            `  ${v.file}: ${v.count} raw color classes (e.g. ${v.examples.join(", ")})`
        )
        .join("\n");
      expect(fileViolationCounts).toEqual([]);
    }
  });

  it("should not have inline font-family declarations in component files", () => {
    const violations: string[] = [];

    // Allowlist: chart components often need inline fontFamily for Recharts config
    const fontAllowlist = [
      "blog-charts/",
      "blogCharts/",
      "components/ui/chart.jsx",
      "admin/analytics/",
      "DeploymentOptions",
    ];

    for (const filePath of componentFiles) {
      const { path: rel, lines } = readComponent(filePath);

      // Skip globals.css utility definitions and allowlisted files
      if (rel.includes("globals.css")) continue;
      if (fontAllowlist.some((p) => rel.includes(p))) continue;

      lines.forEach((line, i) => {
        // Check for inline font-family in style objects or CSS-in-JS
        if (
          /fontFamily:\s*["'](?:Supply|NeueMontreal|DotGothic16)/.test(line) ||
          /font-family:\s*["']?(?:Supply|NeueMontreal|DotGothic16)/.test(line)
        ) {
          // Exclude lines that are in CSS template literals for HubSpot forms
          // (these override third-party rendered HTML and can't use Tailwind)
          if (!line.includes("hs-") && !line.includes("hubspot")) {
            violations.push(
              `${rel}:${i + 1} — Use \`font-supply\`, \`font-sans\`, or \`font-dot-gothic\` class instead of inline font-family`
            );
          }
        }
      });
    }

    // Allow style injection files that target third-party rendered HTML (HubSpot
    // embeds, newsletter forms, etc.) — these can't use Tailwind utility classes
    const styleInjectionPatterns = [
      "wait-list-client",
      "book-a-call",
      "book-a-free-trial/styles",
      "genai-waitlist/styles",
      "timegpt-2-waitlist/styles",
      "newsletter-signup-form.styles",
      "deployment-options", // embedded iframe styling
      "hubspot-styles", // shared HubSpot form styles (CSS-in-JS for 3rd party HTML)
      "newsletter-form-styles", // newsletter form styles (split from hubspot-form-styles)
    ];
    const nonHubspotViolations = violations.filter(
      (v) => !styleInjectionPatterns.some((p) => v.includes(p))
    );

    expect(nonHubspotViolations).toEqual([]);
  });

  it("should prefer theme colors (bg-canvas, text-ink, etc.) over hardcoded hex", () => {
    const violations: string[] = [];

    // Common hardcoded values that have theme equivalents
    const HEX_TO_THEME: Array<[RegExp, string]> = [
      [
        /(?:color|background):\s*#f6f4f0/,
        "Use var(--canvas) or bg-canvas",
      ],
      [
        /(?:color|background):\s*#09090b/,
        "Use var(--ink) or text-ink",
      ],
      [
        /(?:color|background):\s*#ffffff(?!\w)/,
        "Use var(--alt) or bg-white",
      ],
    ];

    // Only check actual component code, not CSS files
    const componentOnly = componentFiles.filter((f) => !f.endsWith(".css"));

    for (const filePath of componentOnly) {
      const { path: rel, lines } = readComponent(filePath);
      if (isAllowlisted(rel)) continue;

      lines.forEach((line, i) => {
        for (const [pattern, suggestion] of HEX_TO_THEME) {
          if (pattern.test(line)) {
            violations.push(`${rel}:${i + 1} — ${suggestion}`);
          }
        }
      });
    }

    // This is a soft check — we expect very few violations
    // The main offenders are WaitListClient forms which style HubSpot embeds
    expect(violations.length).toBeLessThanOrEqual(10);
  });
});
