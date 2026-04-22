import { test as base, expect } from "@playwright/test";
import path from "path";
import fs from "fs";

const USER_STATE = path.join(__dirname, "../.auth/user-state.json");
const ADMIN_STATE = path.join(__dirname, "../.auth/admin-state.json");

/**
 * Ensures the auth state directory and state files exist.
 * If the files are missing (e.g. no credentials in CI), creates empty placeholder
 * files so Playwright does not throw a fatal error on test setup.
 * Tests that require real sessions will skip themselves via beforeEach guards.
 */
function ensureAuthState(filePath: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify({ cookies: [], origins: [] }));
  }
}

ensureAuthState(USER_STATE);
ensureAuthState(ADMIN_STATE);

/**
 * Fixtures for authenticated Playwright tests.
 *
 * Usage:
 *   import { userTest, adminTest, expect } from "../fixtures/authenticated";
 *
 * userTest  — runs as tester@nofromnixtla.com (regular user, no @nixtla.io)
 * adminTest — runs as tester@nixtla.io (admin, @nixtla.io domain)
 */

export const userTest = base.extend({});
userTest.use({ storageState: USER_STATE });

export const adminTest = base.extend({});
adminTest.use({ storageState: ADMIN_STATE });

export { expect };
