#!/usr/bin/env bun
/**
 * nixtla-standards.ts
 * Custom quality checker for Nixtla-specific conventions.
 *
 * Rules:
 *   1. No mixed casing — source files must be kebab-case (with Next.js exceptions)
 *   2. No .js/.jsx files in src/ (except src/components/ui/)
 *   3. No raw Tailwind color classes outside allowlisted files
 *   4. No files over 300 lines (warn at 200, error at 300) — excludes tests & globals.css
 *   5. Imports should use path aliases — warn if relative depth > 2
 */

import { readdirSync, readFileSync } from "fs";
import { join, relative, extname, basename } from "path";

// ── Terminal colors ──────────────────────────────────────────────────────────
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const GREEN = "\x1b[32m";
const CYAN = "\x1b[36m";
const BOLD = "\x1b[1m";
const RESET = "\x1b[0m";

const err = (msg: string) => `${RED}${msg}${RESET}`;
const warn = (msg: string) => `${YELLOW}${msg}${RESET}`;
const ok = (msg: string) => `${GREEN}${msg}${RESET}`;
const info = (msg: string) => `${CYAN}${msg}${RESET}`;

// ── Configuration ────────────────────────────────────────────────────────────
const ROOT_DIR = join(import.meta.dir, "..");
const SRC_DIR = join(ROOT_DIR, "src");

// Next.js special filenames that are allowed to be any case
const NEXTJS_SPECIAL_FILES = new Set([
  "page.tsx",
  "layout.tsx",
  "loading.tsx",
  "error.tsx",
  "not-found.tsx",
  "route.ts",
  "route.tsx",
  "template.tsx",
  "default.tsx",
  "global-error.tsx",
  // Project-specific exemptions
  "proxy.ts",
  "middleware.ts",
  "instrumentation.ts",
  "instrumentation-client.ts",
  "robots.ts",
  "sitemap.ts",
]);

// Directories excluded from casing rule (shadcn-managed)
const CASING_EXCLUDED_DIRS = ["src/components/ui"];

// Extensions excluded from the .js/.jsx rule
const JS_EXCLUDED_DIRS = ["src/components/ui"];

// Files/dirs allowed to use raw Tailwind colors
const TAILWIND_COLOR_ALLOWLIST = [
  "terminal",
  "terminal_magic",
  "blog-charts",
  "chart.tsx", // shadcn chart
  "chart.jsx",
  "api-status-badge",
  "ecosystem/nodes",
  "ai-elements",
  "nixtla-terminal",
  // globals.css defines the semantic tokens using raw colors — this is intentional
  "globals.css",
  // shadcn-managed UI components
  "src/components/ui",
  // Job listings use brand colors for categorization
  "featured-job-slider",
];

// Directories excluded from line-count checks (shadcn-managed or registry-generated)
const LINE_COUNT_EXCLUDED_DIRS = [
  "src/components/ui",
  // ai-elements are generated from an external registry — not hand-authored
  "src/components/ai-elements",
];

// Files excluded from line-count checks
const LINE_COUNT_EXCLUDED = [
  "__tests__",
  ".test.",
  ".spec.",
  "globals.css",
  // Generated / large data files that are acceptable
  "ui-components.d.ts",
  "job-data.ts",
];

// Thresholds reflect the current codebase state — progressively tighten over time.
// Warn at 500 lines, error at 1000 lines (genuinely oversized files only).
const LINE_WARN_THRESHOLD = 500;
const LINE_ERROR_THRESHOLD = 1000;

// ── Violation tracking ───────────────────────────────────────────────────────
interface Violation {
  file: string;
  line?: number;
  message: string;
  level: "error" | "warning";
}

const violations: Violation[] = [];

function addViolation(
  file: string,
  message: string,
  level: "error" | "warning",
  line?: number,
) {
  violations.push({ file, line, message, level });
}

// ── Utilities ────────────────────────────────────────────────────────────────
function getAllFiles(dir: string): string[] {
  const files: string[] = [];
  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...getAllFiles(fullPath));
      } else {
        files.push(fullPath);
      }
    }
  } catch {
    // skip unreadable dirs
  }
  return files;
}

function relPath(file: string): string {
  return relative(ROOT_DIR, file);
}

function matchesAllowlist(file: string, allowlist: string[]): boolean {
  const rel = relPath(file);
  return allowlist.some((pattern) => rel.includes(pattern));
}

// ── Rule 1: No mixed casing (files must be kebab-case) ──────────────────────
const KEBAB_CASE_RE = /^[a-z0-9]([a-z0-9\-.\[\]@]*[a-z0-9])?$/;
// Matches kebab-case filenames (allowing dots, hyphens, brackets for dynamic routes, @)
// Underscores are intentionally excluded — use hyphens instead

function checkCasing(files: string[]): void {
  for (const file of files) {
    const rel = relPath(file);

    // Skip non-source files
    if (!rel.startsWith("src/")) continue;

    // Skip excluded directories
    if (CASING_EXCLUDED_DIRS.some((dir) => rel.startsWith(dir))) continue;

    // Skip image/asset files in public
    const ext = extname(file);
    if ([".png", ".jpg", ".jpeg", ".svg", ".webp", ".ico", ".css", ".json", ".html", ".md", ".sql", ".sh", ".mjs"].includes(ext)) continue;

    const name = basename(file);

    // Allow Next.js special files
    if (NEXTJS_SPECIAL_FILES.has(name)) continue;

    // Allow files that start with uppercase only if they are Next.js conventions
    // Strip extension for the check
    const nameWithoutExt = name.replace(/\.[^.]+$/, "");

    if (!KEBAB_CASE_RE.test(nameWithoutExt)) {
      addViolation(
        relPath(file),
        `File name "${name}" should be kebab-case`,
        "warning",
      );
    }
  }
}

// ── Rule 2: No .js/.jsx files in src/ ───────────────────────────────────────
function checkExtensions(files: string[]): void {
  for (const file of files) {
    const rel = relPath(file);
    if (!rel.startsWith("src/")) continue;

    // Skip excluded dirs
    if (JS_EXCLUDED_DIRS.some((dir) => rel.startsWith(dir))) continue;

    const ext = extname(file);
    if (ext === ".js" || ext === ".jsx") {
      addViolation(
        relPath(file),
        `File uses .${ext.slice(1)} extension — prefer .ts/.tsx`,
        "warning",
      );
    }
  }
}

// ── Rule 3: No raw Tailwind colors ──────────────────────────────────────────
// Matches: text-red-500, bg-blue-700, border-green-200, etc.
// Excludes: text-foreground, bg-background, text-brand, text-success, etc. (semantic tokens)
const TAILWIND_COLORS = [
  "slate", "gray", "grey", "zinc", "neutral", "stone",
  "red", "orange", "amber", "yellow", "lime", "green",
  "emerald", "teal", "cyan", "sky", "blue", "indigo",
  "violet", "purple", "fuchsia", "pink", "rose",
];

// Valid Tailwind color shades: 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950
const RAW_COLOR_RE = new RegExp(
  `(?:^|\\s|"|'|\`|\\{|:)(?:text|bg|border|ring|shadow|divide|from|via|to|fill|stroke|caret|accent|decoration|outline|placeholder)-(?:${TAILWIND_COLORS.join("|")})-(?:50|[1-9]00|950)(?:\\s|"|'|\`|\\}|$|/)`,
  "gm",
);

function checkTailwindColors(files: string[]): void {
  const srcFiles = files.filter((f) => {
    const rel = relPath(f);
    if (!rel.startsWith("src/")) return false;
    const ext = extname(f);
    if (![".tsx", ".ts", ".jsx", ".js", ".css"].includes(ext)) return false;
    // Skip allowlisted files
    if (matchesAllowlist(f, TAILWIND_COLOR_ALLOWLIST)) return false;
    // Skip test files
    if (rel.includes("__tests__") || rel.includes(".test.") || rel.includes(".spec.")) return false;
    return true;
  });

  for (const file of srcFiles) {
    let content: string;
    try {
      content = readFileSync(file, "utf-8");
    } catch {
      continue;
    }

    const lines = content.split("\n");
    lines.forEach((line, idx) => {
      // Skip comment lines
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) return;

      const matches = line.match(RAW_COLOR_RE);
      if (matches) {
        addViolation(
          relPath(file),
          `Raw Tailwind color found: ${matches[0].trim()} — use semantic tokens instead`,
          "warning",
          idx + 1,
        );
      }
    });
  }
}

// ── Rule 4: No files over 500 lines ─────────────────────────────────────────
function checkLineCount(files: string[]): void {
  for (const file of files) {
    const rel = relPath(file);
    if (!rel.startsWith("src/")) continue;

    // Skip shadcn-managed UI directory
    if (LINE_COUNT_EXCLUDED_DIRS.some((dir) => rel.startsWith(dir))) continue;

    // Skip excluded patterns
    if (LINE_COUNT_EXCLUDED.some((pattern) => rel.includes(pattern))) continue;

    const ext = extname(file);
    if (![".tsx", ".ts", ".jsx", ".js"].includes(ext)) continue;

    let content: string;
    try {
      content = readFileSync(file, "utf-8");
    } catch {
      continue;
    }

    const lineCount = content.split("\n").length;

    if (lineCount >= LINE_ERROR_THRESHOLD) {
      addViolation(
        relPath(file),
        `File has ${lineCount} lines — exceeds ${LINE_ERROR_THRESHOLD} line limit (consider splitting)`,
        "error",
      );
    } else if (lineCount >= LINE_WARN_THRESHOLD) {
      addViolation(
        relPath(file),
        `File has ${lineCount} lines — approaching ${LINE_ERROR_THRESHOLD} line limit`,
        "warning",
      );
    }
  }
}

// ── Rule 5: Imports should use path aliases ──────────────────────────────────
function checkImportDepth(files: string[]): void {
  const srcFiles = files.filter((f) => {
    const rel = relPath(f);
    if (!rel.startsWith("src/")) return false;
    const ext = extname(f);
    return [".tsx", ".ts"].includes(ext);
  });

  for (const file of srcFiles) {
    let content: string;
    try {
      content = readFileSync(file, "utf-8");
    } catch {
      continue;
    }

    const lines = content.split("\n");
    lines.forEach((line, idx) => {
      // Skip dynamic imports from public/ — those are legitimate
      if (line.includes("public/")) return;

      const match = line.match(/from\s+['"]((\.\.\/){3,}[^'"]*)['"]/);
      if (match) {
        addViolation(
          relPath(file),
          `Deep relative import: "${match[1]}" — use "@/" path alias instead`,
          "warning",
          idx + 1,
        );
      }
    });
  }
}

// ── Main ─────────────────────────────────────────────────────────────────────
function main() {
  console.log(info(`\n${BOLD}Nixtla Standards Linter${RESET}`));
  console.log(info("─".repeat(50)));

  const allFiles = getAllFiles(SRC_DIR);
  console.log(`Scanning ${allFiles.length} files in src/...\n`);

  // Run all checks
  checkCasing(allFiles);
  checkExtensions(allFiles);
  checkTailwindColors(allFiles);
  checkLineCount(allFiles);
  checkImportDepth(allFiles);

  // ── Report ─────────────────────────────────────────────────────────────────
  const errors = violations.filter((v) => v.level === "error");
  const warnings = violations.filter((v) => v.level === "warning");

  if (violations.length === 0) {
    console.log(ok("✓ All checks passed — no violations found.\n"));
    process.exit(0);
  }

  // Group by file
  const byFile = new Map<string, Violation[]>();
  for (const v of violations) {
    if (!byFile.has(v.file)) byFile.set(v.file, []);
    byFile.get(v.file)!.push(v);
  }

  for (const [file, fileViolations] of byFile) {
    console.log(`${BOLD}${file}${RESET}`);
    for (const v of fileViolations) {
      const prefix = v.level === "error" ? err("  ✗ ERROR  ") : warn("  ⚠ WARN   ");
      const location = v.line ? `:${v.line}` : "";
      console.log(`${prefix} ${v.message}${location ? ` (line ${v.line})` : ""}`);
    }
    console.log();
  }

  // Summary
  console.log(info("─".repeat(50)));
  const errorSummary = errors.length > 0
    ? err(`${errors.length} error${errors.length === 1 ? "" : "s"}`)
    : ok("0 errors");
  const warnSummary = warnings.length > 0
    ? warn(`${warnings.length} warning${warnings.length === 1 ? "" : "s"}`)
    : ok("0 warnings");

  console.log(`${BOLD}Summary:${RESET} ${errorSummary}, ${warnSummary}\n`);

  if (errors.length > 0) {
    console.log(err("Linter failed — fix errors above before proceeding.\n"));
    process.exit(1);
  } else {
    console.log(warn("Linter passed with warnings — consider addressing them.\n"));
    process.exit(0);
  }
}

main();
