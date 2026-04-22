import { test, expect } from "../fixtures/base";

test.describe("Security HTTP headers", () => {
  test.describe("Homepage security headers", () => {
    test("includes X-Content-Type-Options: nosniff", async ({ page }) => {
      const response = await page.goto("/", {
        waitUntil: "domcontentloaded",
      });

      expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    });

    test("includes X-Frame-Options: DENY", async ({ page }) => {
      const response = await page.goto("/", {
        waitUntil: "domcontentloaded",
      });

      expect(response?.headers()["x-frame-options"]).toBe("DENY");
    });

    test("includes Referrer-Policy: strict-origin-when-cross-origin", async ({
      page,
    }) => {
      const response = await page.goto("/", {
        waitUntil: "domcontentloaded",
      });

      expect(response?.headers()["referrer-policy"]).toBe(
        "strict-origin-when-cross-origin"
      );
    });

    test("includes Content-Security-Policy with required directives", async ({
      page,
    }) => {
      const response = await page.goto("/", {
        waitUntil: "domcontentloaded",
      });

      const csp = response?.headers()["content-security-policy"];
      expect(csp).toBeDefined();
      expect(csp).toContain("default-src");
      expect(csp).toContain("script-src");
      expect(csp).toContain("object-src 'none'");
    });

    test("includes Permissions-Policy with camera and microphone denied", async ({
      page,
    }) => {
      const response = await page.goto("/", {
        waitUntil: "domcontentloaded",
      });

      const permissionsPolicy = response?.headers()["permissions-policy"];
      expect(permissionsPolicy).toBeDefined();
      expect(permissionsPolicy).toContain("camera=()");
      expect(permissionsPolicy).toContain("microphone=()");
    });

    test("does not expose X-Powered-By header", async ({ page }) => {
      const response = await page.goto("/", {
        waitUntil: "domcontentloaded",
      });

      expect(response?.headers()["x-powered-by"]).toBeUndefined();
    });
  });

  test.describe("API endpoint headers", () => {
    test("GET /api/status returns JSON content-type", async ({ request }) => {
      const response = await request.get("/api/status");

      expect(response.status()).toBe(200);
      const contentType = response.headers()["content-type"];
      expect(contentType).toBeDefined();
      expect(contentType).toContain("application/json");
    });
  });

  test.describe("Blog page security headers", () => {
    test("blog page includes security headers", async ({ page }) => {
      const response = await page.goto("/blog", {
        waitUntil: "domcontentloaded",
      });

      const headers = response?.headers() ?? {};

      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["referrer-policy"]).toBe(
        "strict-origin-when-cross-origin"
      );
      expect(headers["content-security-policy"]).toBeDefined();
      expect(headers["permissions-policy"]).toBeDefined();
    });
  });

  test.describe("CSP policy validation", () => {
    test("CSP does not use wildcard for script-src", async ({ page }) => {
      const response = await page.goto("/", {
        waitUntil: "domcontentloaded",
      });

      const csp = response?.headers()["content-security-policy"] ?? "";
      // Extract the script-src directive value
      const scriptSrcMatch = csp.match(
        /script-src\s+([^;]+)/
      );
      expect(scriptSrcMatch).not.toBeNull();

      const scriptSrcValue = scriptSrcMatch![1];
      // A bare * would allow scripts from any origin
      // Split on whitespace and check no token is exactly "*"
      const tokens = scriptSrcValue.trim().split(/\s+/);
      expect(tokens).not.toContain("*");
    });
  });
});
