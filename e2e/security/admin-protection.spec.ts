import { test, expect } from "@playwright/test";

/**
 * Admin protection tests -- run WITHOUT preview auth cookie.
 * Verifies that the proxy blocks unauthenticated access to admin API
 * routes and redirects protected pages to the preview-auth gate.
 */
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Admin API auth gate", () => {
  test("GET /api/admin/users without auth returns 401", async ({ request }) => {
    const res = await request.get("/api/admin/users");
    expect(res.status()).toBe(401);

    const body = await res.json();
    expect(body).toEqual({ error: "Unauthorized" });
  });

  test("GET /api/admin/analytics without auth returns 401", async ({
    request,
  }) => {
    const res = await request.get("/api/admin/analytics");
    expect(res.status()).toBe(401);

    const body = await res.json();
    expect(body).toEqual({ error: "Unauthorized" });
  });

  test("401 response does not leak implementation details", async ({
    request,
  }) => {
    const res = await request.get("/api/admin/users");
    expect(res.status()).toBe(401);

    const text = await res.text();
    // Must not contain stack traces, node_modules paths, or TS file references
    expect(text).not.toContain("stack");
    expect(text).not.toContain("node_modules");
    expect(text).not.toContain(".ts:");
  });
});

test.describe("Preview auth redirect gate", () => {
  test("/documentation redirects to /preview-auth without cookie", async ({
    page,
  }) => {
    await page.goto("/documentation", { waitUntil: "domcontentloaded" });
    const url = new URL(page.url());
    expect(url.pathname).toBe("/preview-auth");
    expect(url.searchParams.get("redirect")).toBe("/documentation");
  });

  test("/admin does NOT redirect to /preview-auth (gate removed)", async ({
    page,
  }) => {
    await page.goto("/admin", { waitUntil: "domcontentloaded" });
    const url = new URL(page.url());
    expect(url.pathname).not.toBe("/preview-auth");
  });

  test("/dashboard does NOT redirect to /preview-auth (gate removed)", async ({
    page,
  }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    const url = new URL(page.url());
    expect(url.pathname).not.toBe("/preview-auth");
  });
});
