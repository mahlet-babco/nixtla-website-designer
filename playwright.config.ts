import { defineConfig, devices } from "@playwright/test";
import path from "path";

const STORAGE_STATE = path.join(__dirname, "e2e/.auth/storage-state.json");
const PORT = process.env.E2E_PORT ?? "3000";
const BASE_URL = `http://localhost:${PORT}`;
const IS_CI = !!process.env.CI;

export default defineConfig({
  globalSetup: "./e2e/global-setup.ts",
  testDir: "./e2e",
  testIgnore: ["**/visual-regression/**"],
  outputDir: "./e2e/.results",

  /*
   * In CI: fully parallel across files AND tests (production build is stable).
   * Locally: sequential within files (Turbopack compiles on-demand).
   */
  fullyParallel: IS_CI,
  /*
   * CI uses production build (pre-compiled, no on-demand compilation),
   * so we can safely run more workers. Local dev stays at 2 for Turbopack.
   */
  workers: IS_CI ? "50%" : 2,

  forbidOnly: IS_CI,
  retries: IS_CI ? 1 : 0,

  reporter: IS_CI
    ? [["html", { open: "never" }], ["github"]]
    : [["html", { open: "on-failure" }], ["list"]],

  /* Shorter timeout in CI (production build is faster), generous locally */
  timeout: IS_CI ? 30_000 : 60_000,
  expect: { timeout: IS_CI ? 10_000 : 15_000 },

  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
    ...devices["Desktop Chrome"],
    navigationTimeout: IS_CI ? 20_000 : 45_000,
    storageState: STORAGE_STATE,
  },

  webServer: {
    /*
     * CI: use `bun start` (production server, pre-built — instant page serving).
     * Local: use `bun run dev` (Turbopack dev server with HMR).
     */
    command: IS_CI
      ? `bun start -- --port ${PORT}`
      : `bun run dev -- --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !IS_CI,
    timeout: IS_CI ? 30_000 : 120_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
