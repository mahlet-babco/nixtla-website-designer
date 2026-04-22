import { test, expect } from "../fixtures/base";

test.describe("XSS and injection safety", () => {
  test("blog slug with script tag injection returns 404, not 500", async ({
    page,
  }) => {
    const response = await page.goto(
      "/blog/<script>alert('xss')</script>",
      { waitUntil: "domcontentloaded" }
    );

    const status = response?.status() ?? 0;
    // Must not cause a server error; 404 is the expected safe response
    expect(status).toBeLessThan(500);
    // Should be a 404 (not found) for an invalid slug
    expect(status).toBe(404);
  });

  test("success story slug with SQL injection is safe, no 500", async ({
    page,
  }) => {
    const response = await page.goto(
      "/success-stories/'; DROP TABLE users;--",
      { waitUntil: "domcontentloaded" }
    );

    const status = response?.status() ?? 0;
    // Must not cause a server error
    expect(status).toBeLessThan(500);
  });

  test("invalid documentation library path is safe, no 500", async ({
    page,
  }) => {
    const response = await page.goto(
      "/docs/../../etc/passwd",
      { waitUntil: "domcontentloaded" }
    );

    const status = response?.status() ?? 0;
    // Must not cause a server error
    expect(status).toBeLessThan(500);
  });

  test("query string with XSS payload does not cause server error", async ({
    page,
  }) => {
    const xssPayloads = [
      "/?q=<script>alert(1)</script>",
      "/?search=<img+src=x+onerror=alert(1)>",
      '/blog?category="; DROP TABLE posts;--',
    ];

    for (const path of xssPayloads) {
      const response = await page.goto(path, {
        waitUntil: "domcontentloaded",
      });

      const status = response?.status() ?? 0;
      expect
        .soft(status, `${path} returned ${status}`)
        .toBeLessThan(500);
    }
  });

  test("blog slug with encoded script tag is safe", async ({ page }) => {
    const response = await page.goto(
      "/blog/%3Cscript%3Ealert(1)%3C%2Fscript%3E",
      { waitUntil: "domcontentloaded" }
    );

    const status = response?.status() ?? 0;
    expect(status).toBeLessThan(500);
  });

  test("success story slug with event handler injection is safe", async ({
    page,
  }) => {
    const response = await page.goto(
      '/success-stories/test" onmouseover="alert(1)',
      { waitUntil: "domcontentloaded" }
    );

    const status = response?.status() ?? 0;
    expect(status).toBeLessThan(500);
  });
});
