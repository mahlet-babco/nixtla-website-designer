import { test, expect } from "../fixtures/base";

/**
 * Error response security tests.
 *
 * Verify that error pages and API error responses do not leak
 * sensitive implementation details (file paths, database info, etc.).
 */

test.describe("Error response information leakage", () => {
  test("404 page does not leak file paths or build internals", async ({
    page,
  }) => {
    await page.goto("/this-page-does-not-exist-at-all", {
      waitUntil: "domcontentloaded",
    });

    const bodyText = await page.locator("body").innerText();
    const content = (bodyText ?? "").toLowerCase();

    // Must not expose Node/webpack internals
    expect(content).not.toContain("node_modules");
    expect(content).not.toContain("webpack");

    // Must not expose source file paths
    expect(content).not.toContain("src/app/");
    expect(content).not.toContain(".tsx");
  });

  test("admin API error with invalid Bearer token does not expose database details", async ({
    request,
  }) => {
    const res = await request.get("/api/admin/analytics", {
      headers: {
        Authorization: "Bearer invalid-token-12345",
      },
    });

    // Should be an auth error (401 or 403), not a 500
    expect(res.status()).toBeLessThan(500);

    const text = await res.text();
    const lower = text.toLowerCase();

    // Must not expose database technology or connection info
    expect(lower).not.toContain("supabase");
    expect(lower).not.toContain("postgres");
    expect(lower).not.toContain("connection");

    // Must not expose IP addresses (simple IPv4 pattern)
    expect(text).not.toMatch(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/);
  });
});
