import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.E2E_PORT ?? "3001";
const IS_CI = !!process.env.CI;

/**
 * Visual regression Playwright config.
 *
 * Two modes, selected via the BASELINE_URL env var:
 *  - BASELINE_URL=https://web-git-development.nixtla.dev  → screenshot a Vercel
 *    preview deployment (base branch); bypass header injected automatically via
 *    VERCEL_AUTOMATION_BYPASS_SECRET when set.
 *  - BASELINE_URL=https://www.nixtla.io  → screenshot the live production site.
 *  - (unset)  → run against the locally-built app (PR comparison step).
 */
const BASELINE_URL = process.env.BASELINE_URL;
const BASE_URL = BASELINE_URL ?? `http://localhost:${PORT}`;
const IS_EXTERNAL = !!BASELINE_URL;
const BYPASS_SECRET = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

export default defineConfig({
  testDir: "./e2e/visual-regression",
  outputDir: "./e2e/.results",
  fullyParallel: true,
  forbidOnly: IS_CI,
  retries: 0,
  workers: IS_CI ? "50%" : 2,
  reporter: IS_CI
    ? [["html", { open: "never" }], ["github"]]
    : [["html", { open: "on-failure" }], ["list"]],
  timeout: 60_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL: BASE_URL,
    ...devices["Desktop Chrome"],
    navigationTimeout: IS_CI ? 30_000 : 60_000,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
    // Inject bypass header when capturing from Vercel preview deployments
    // (protected by Vercel Authentication). Not needed for nixtla.io or localhost.
    ...(IS_EXTERNAL && BYPASS_SECRET
      ? { extraHTTPHeaders: { "x-vercel-protection-bypass": BYPASS_SECRET } }
      : {}),
  },
  // Only spin up a local server when comparing against the branch build.
  // When capturing baselines from an external URL, the server is already live.
  ...(!IS_EXTERNAL && {
    webServer: {
      command: IS_CI
        ? `bun start -- --port ${PORT}`
        : `bun run dev -- --port ${PORT}`,
      url: BASE_URL,
      reuseExistingServer: !IS_CI,
      timeout: IS_CI ? 30_000 : 120_000,
      stdout: "pipe",
      stderr: "pipe",
    },
  }),
});
