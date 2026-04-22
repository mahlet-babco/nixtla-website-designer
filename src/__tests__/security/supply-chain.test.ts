/**
 * Supply chain security tests.
 *
 * Ensures no known compromised npm packages are present in the lockfile
 * or as direct dependencies. This is a regression guard — if a compromised
 * package is introduced (directly or transitively), CI fails immediately.
 *
 * Reference: https://socket.dev/blog/axios-npm-package-compromised
 */

import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { describe, it, expect } from "vitest";

const ROOT = resolve(process.cwd());

// ── Known compromised packages ──────────────────────────────────────────────
// Each entry: [package@version, reason]
const COMPROMISED: [string, string][] = [
  // Axios supply chain attack — March 2026
  ["axios@0.30.4", "Deploys RAT via postinstall hook (C2: sfrclak.com)"],
  ["axios@1.14.1", "Deploys RAT via postinstall hook (C2: sfrclak.com)"],
  ["plain-crypto-js@4.2.0", "Malicious dependency from compromised axios"],
  ["plain-crypto-js@4.2.1", "Malicious dependency from compromised axios"],
  [
    "@shadanai/openclaw@2026.3.28-2",
    "Related to axios supply chain attack",
  ],
  [
    "@shadanai/openclaw@2026.3.28-3",
    "Related to axios supply chain attack",
  ],
  [
    "@shadanai/openclaw@2026.3.31-1",
    "Related to axios supply chain attack",
  ],
  [
    "@shadanai/openclaw@2026.3.31-2",
    "Related to axios supply chain attack",
  ],
  ["@qqbrowser/openclaw-qbot@0.0.130", "Related to axios supply chain attack"],
];

/** Known compromised axios versions that our override must exclude. */
const COMPROMISED_AXIOS_VERSIONS = ["1.14.1", "0.30.4"];

/**
 * Returns true if pkgAtVersion (e.g. "axios@1.14.1") appears in any lockfile.
 *
 * - bun.lock (text, v1.2+): keys use JSON-quoted format → search for `"pkg@version"`
 * - bun.lockb (binary): package strings are ASCII but NOT quoted → search bare `pkg@version`
 */
function isInAnyLockfile(pkgAtVersion: string): boolean {
  // Text lockfile (bun v1.2+) — keys are quoted: "axios@1.14.1"
  const textLock = resolve(ROOT, "bun.lock");
  if (existsSync(textLock)) {
    const content = readFileSync(textLock, "utf-8");
    if (content.includes(`"${pkgAtVersion}"`)) return true;
  }

  // Binary lockfile — ASCII strings present but without surrounding quotes
  const binLock = resolve(ROOT, "bun.lockb");
  if (existsSync(binLock)) {
    const content = readFileSync(binLock, "latin1");
    if (content.includes(pkgAtVersion)) return true;
  }

  return false;
}

function readPackageJson(): Record<string, unknown> {
  const pkgPath = resolve(ROOT, "package.json");
  return JSON.parse(readFileSync(pkgPath, "utf-8"));
}

// Load semver for range validation — it's a transitive dep of checkly.
// Tests that depend on it are explicitly skipped (not silently passed) when unavailable.
let semver: { satisfies: (v: string, r: string) => boolean } | null = null;
try {
   
  semver = require("semver");
} catch {
  // semver not in node_modules — range tests will be skipped via it.skipIf
}

describe("Supply chain security", () => {
  const pkg = readPackageJson();

  const directDeps: Record<string, string> = {
    ...(pkg.dependencies as Record<string, string>),
    ...(pkg.devDependencies as Record<string, string>),
    ...(pkg.optionalDependencies as Record<string, string>),
  };

  // ── Lockfile presence guard ────────────────────────────────────────────────
  // Without a lockfile all transitive checks pass vacuously — this catches that.
  it("a lockfile must be present so dependency checks are not vacuous", () => {
    const hasTextLock = existsSync(resolve(ROOT, "bun.lock"));
    const hasBinLock = existsSync(resolve(ROOT, "bun.lockb"));
    expect(
      hasTextLock || hasBinLock,
      "No lockfile found (bun.lock or bun.lockb). All lockfile-based checks would pass vacuously — commit a lockfile."
    ).toBe(true);
  });

  // ── Per-package checks ─────────────────────────────────────────────────────
  for (const [pkgAtVersion, reason] of COMPROMISED) {
    it(`lockfile must not contain ${pkgAtVersion}`, () => {
      expect(
        isInAnyLockfile(pkgAtVersion),
        `SUPPLY CHAIN ALERT: "${pkgAtVersion}" detected in lockfile.\nReason: ${reason}\nSee: https://socket.dev/blog/axios-npm-package-compromised`
      ).toBe(false);
    });

    it(`package.json must not directly depend on ${pkgAtVersion}`, () => {
      // Split on the last @ to handle scoped packages like @scope/pkg@version
      const [name, version] = pkgAtVersion.split(/@(?=[^@]+$)/);
      const declared = directDeps[name];
      // Strip all leading non-digit characters (^, ~, >=, =, etc.) before comparing
      const isDirectDep = declared?.replace(/^[^\d]+/, "") === version;
      expect(
        isDirectDep,
        `SUPPLY CHAIN ALERT: "${pkgAtVersion}" declared as direct dependency.\nReason: ${reason}`
      ).toBe(false);
    });
  }

  // ── Axios override checks ──────────────────────────────────────────────────
  it("axios override must exist to block compromised versions", () => {
    const overrides = pkg.overrides as Record<string, string> | undefined;
    expect(
      overrides?.["axios"],
      "No axios override found in package.json. Add an override to prevent semver from resolving to compromised versions (1.14.1, 0.30.4)."
    ).toBeDefined();
  });

  it("axios override must not itself be a compromised version", () => {
    const overrides = pkg.overrides as Record<string, string> | undefined;
    const axiosOverride = overrides?.["axios"];
    if (!axiosOverride) return; // covered by the test above

    for (const badVer of COMPROMISED_AXIOS_VERSIONS) {
      const isExactBadPin = axiosOverride.replace(/^[^\d]+/, "") === badVer;
      expect(
        isExactBadPin,
        `axios override "${axiosOverride}" pins to compromised version ${badVer}`
      ).toBe(false);
    }
  });

  // Explicitly skipped (not silently passed) when semver is unavailable.
  it.skipIf(!semver)(
    "axios override range must not satisfy compromised versions (semver)",
    () => {
      const overrides = pkg.overrides as Record<string, string> | undefined;
      const axiosOverride = overrides?.["axios"];
      if (!axiosOverride || !semver) return;

      for (const badVer of COMPROMISED_AXIOS_VERSIONS) {
        expect(
          semver.satisfies(badVer, axiosOverride),
          `axios override "${axiosOverride}" satisfies compromised version ${badVer} — tighten the override range`
        ).toBe(false);
      }
    }
  );
});
