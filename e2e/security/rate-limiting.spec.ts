import { test, expect } from "../fixtures/base";

test.describe("Rate limiting E2E", () => {
  /**
   * /api/user/onboard is rate-limited to 5 req/min.
   * Sending 10 rapid POST requests should trigger at least one 429.
   */
  test("rapid requests to /api/user/onboard eventually get 429", async ({
    request,
  }) => {
    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request.post("/api/user/onboard")
      )
    );

    const statuses = responses.map((r) => r.status());
    const has429 = statuses.some((s) => s === 429);

    expect(has429).toBe(true);
  });

  /**
   * When the rate limiter returns 429, the JSON body must contain
   * { error: "Too many requests" }.
   */
  test("429 response body is JSON with error message", async ({
    request,
  }) => {
    // Exhaust the limiter by sending enough requests
    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request.post("/api/user/onboard")
      )
    );

    const blockedResponse = responses.find((r) => r.status() === 429);
    expect(blockedResponse).toBeDefined();

    const body = await blockedResponse!.json();
    expect(body).toHaveProperty("error");
    expect(body.error).toBe("Too many requests");
  });

  /**
   * A 429 response must include a Retry-After header with a positive
   * numeric value (seconds until the client can retry).
   */
  test("429 response has Retry-After header", async ({ request }) => {
    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request.post("/api/user/onboard")
      )
    );

    const blockedResponse = responses.find((r) => r.status() === 429);
    expect(blockedResponse).toBeDefined();

    const retryAfter = blockedResponse!.headers()["retry-after"];
    expect(retryAfter).toBeDefined();

    const value = Number(retryAfter);
    expect(Number.isNaN(value)).toBe(false);
    expect(value).toBeGreaterThan(0);
  });

  /**
   * Normal page routes are NOT rate-limited. Loading the homepage
   * multiple times should never result in a 429.
   */
  test("normal page loads are not rate limited", async ({ page }) => {
    for (let i = 0; i < 5; i++) {
      const response = await page.goto("/", {
        waitUntil: "domcontentloaded",
      });

      const status = response?.status() ?? 0;
      expect(status).not.toBe(429);
    }
  });
});
