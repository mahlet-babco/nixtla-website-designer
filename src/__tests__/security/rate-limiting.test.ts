// Set env var before any module imports so the IIFE in proxy.ts picks it up
process.env.PREVIEW_PASSWORD = "test-preview-password";

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Unique IP generator to avoid collision with other tests / parallel runs. */
function uniqueIp(prefix = "10.0.0"): string {
  return `${prefix}.${Math.floor(Math.random() * 255)}-${Date.now()}`;
}

/** Create a NextRequest aimed at nixtla.io with optional overrides. */
function createRequest(
  path: string,
  options: {
    ip?: string;
    method?: string;
    headers?: Record<string, string>;
  } = {}
): NextRequest {
  const url = `https://nixtla.io${path}`;
  const headers: Record<string, string> = {
    host: "nixtla.io",
    ...(options.ip ? { "x-forwarded-for": options.ip } : {}),
    ...options.headers,
  };
  return new NextRequest(url, {
    method: options.method ?? "GET",
    headers,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Rate Limiting Security", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Reset modules so each test block gets fresh RateLimiter instances
    vi.resetModules();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // -----------------------------------------------------------------------
  // 1. IP isolation
  // -----------------------------------------------------------------------
  describe("IP isolation", () => {
    it("different IPs are rate-limited independently", async () => {
      const { proxy } = await import("@/proxy");

      const ipA = uniqueIp("192.168.1");
      const ipB = uniqueIp("192.168.2");

      // Exhaust the onboard limiter (5 req/min) for IP A
      for (let i = 0; i < 5; i++) {
        const res = proxy(
          createRequest("/api/user/onboard", { ip: ipA, method: "POST" })
        );
        expect(res.status).not.toBe(429);
      }

      // IP A should now be rate-limited
      const blockedA = proxy(
        createRequest("/api/user/onboard", { ip: ipA, method: "POST" })
      );
      expect(blockedA.status).toBe(429);

      // IP B should still be allowed
      const allowedB = proxy(
        createRequest("/api/user/onboard", { ip: ipB, method: "POST" })
      );
      expect(allowedB.status).not.toBe(429);
    });

    it("uses the first IP from x-forwarded-for", async () => {
      const { proxy } = await import("@/proxy");

      const realIp = uniqueIp("172.16.0");
      const proxyIp = uniqueIp("10.10.10");
      const forwardedFor = `${realIp}, ${proxyIp}`;

      // Exhaust the onboard limiter using the combined header
      for (let i = 0; i < 5; i++) {
        const res = proxy(
          createRequest("/api/user/onboard", {
            ip: forwardedFor,
            method: "POST",
          })
        );
        expect(res.status).not.toBe(429);
      }

      // Should be blocked now (keyed on realIp, the first in the list)
      const blocked = proxy(
        createRequest("/api/user/onboard", {
          ip: forwardedFor,
          method: "POST",
        })
      );
      expect(blocked.status).toBe(429);

      // A request from the second IP alone should still be allowed
      const allowed = proxy(
        createRequest("/api/user/onboard", {
          ip: proxyIp,
          method: "POST",
        })
      );
      expect(allowed.status).not.toBe(429);
    });
  });

  // -----------------------------------------------------------------------
  // 2. All protected endpoints enforce rate limits
  // -----------------------------------------------------------------------
  describe("all protected endpoints enforce rate limits", () => {
    it("/api/admin/* returns 429 after 60 requests", async () => {
      const { proxy } = await import("@/proxy");

      const ip = uniqueIp("10.1.0");

      // Send 60 requests — all should pass rate limiting
      for (let i = 0; i < 60; i++) {
        const res = proxy(
          createRequest("/api/admin/users", {
            ip,
            headers: { Authorization: "Bearer test-token" },
          })
        );
        expect(res.status).not.toBe(429);
      }

      // 61st should be 429
      const blocked = proxy(
        createRequest("/api/admin/users", {
          ip,
          headers: { Authorization: "Bearer test-token" },
        })
      );
      expect(blocked.status).toBe(429);
    });

    it("/api/user/onboard returns 429 after 5 requests", async () => {
      const { proxy } = await import("@/proxy");

      const ip = uniqueIp("10.2.0");

      for (let i = 0; i < 5; i++) {
        const res = proxy(
          createRequest("/api/user/onboard", { ip, method: "POST" })
        );
        expect(res.status).not.toBe(429);
      }

      const blocked = proxy(
        createRequest("/api/user/onboard", { ip, method: "POST" })
      );
      expect(blocked.status).toBe(429);
    });

    it("/api/logs returns 429 after 30 requests", async () => {
      const { proxy } = await import("@/proxy");

      const ip = uniqueIp("10.8.0");

      for (let i = 0; i < 30; i++) {
        const res = proxy(
          createRequest("/api/logs", { ip, method: "POST" })
        );
        expect(res.status).not.toBe(429);
      }

      const blocked = proxy(
        createRequest("/api/logs", { ip, method: "POST" })
      );
      expect(blocked.status).toBe(429);
    });

    it("/preview-auth returns 429 after 10 requests", async () => {
      const { proxy } = await import("@/proxy");

      const ip = uniqueIp("10.3.0");

      for (let i = 0; i < 10; i++) {
        const res = proxy(createRequest("/preview-auth", { ip }));
        expect(res.status).not.toBe(429);
      }

      const blocked = proxy(createRequest("/preview-auth", { ip }));
      expect(blocked.status).toBe(429);
    });
  });

  // -----------------------------------------------------------------------
  // 3. 429 response format
  // -----------------------------------------------------------------------
  describe("429 response format", () => {
    it("includes a Retry-After header that is a positive number", async () => {
      const { proxy } = await import("@/proxy");

      const ip = uniqueIp("10.4.0");

      // Exhaust the onboard limiter (fastest to fill: 5 req/min)
      for (let i = 0; i < 5; i++) {
        proxy(
          createRequest("/api/user/onboard", { ip, method: "POST" })
        );
      }

      const blocked = proxy(
        createRequest("/api/user/onboard", { ip, method: "POST" })
      );

      expect(blocked.status).toBe(429);

      const retryAfter = blocked.headers.get("Retry-After");
      expect(retryAfter).toBeDefined();
      expect(retryAfter).not.toBeNull();

      const value = Number(retryAfter);
      expect(Number.isNaN(value)).toBe(false);
      expect(value).toBeGreaterThan(0);
    });

    it("body contains an error message", async () => {
      const { proxy } = await import("@/proxy");

      const ip = uniqueIp("10.5.0");

      for (let i = 0; i < 5; i++) {
        proxy(
          createRequest("/api/user/onboard", { ip, method: "POST" })
        );
      }

      const blocked = proxy(
        createRequest("/api/user/onboard", { ip, method: "POST" })
      );

      const body = await blocked.json();
      expect(body).toHaveProperty("error");
      expect(body.error).toBe("Too many requests");
    });
  });

  // -----------------------------------------------------------------------
  // 4. Window expiry — requests allowed again after the window passes
  // -----------------------------------------------------------------------
  describe("window expiry", () => {
    it("requests are allowed again after the rate limit window expires", async () => {
      const { proxy } = await import("@/proxy");

      const ip = uniqueIp("10.6.0");

      // Exhaust the onboard limiter (5 req/min, window = 60 000 ms)
      for (let i = 0; i < 5; i++) {
        proxy(
          createRequest("/api/user/onboard", { ip, method: "POST" })
        );
      }

      // Confirm blocked
      const blocked = proxy(
        createRequest("/api/user/onboard", { ip, method: "POST" })
      );
      expect(blocked.status).toBe(429);

      // Advance time past the 60-second window
      vi.advanceTimersByTime(60_001);

      // Should be allowed again
      const allowed = proxy(
        createRequest("/api/user/onboard", { ip, method: "POST" })
      );
      expect(allowed.status).not.toBe(429);
    });

    it("window rolls — early timestamps expire while recent ones remain", async () => {
      const { proxy } = await import("@/proxy");

      const ip = uniqueIp("10.7.0");

      // Send 3 requests at t=0
      for (let i = 0; i < 3; i++) {
        proxy(
          createRequest("/api/user/onboard", { ip, method: "POST" })
        );
      }

      // Advance 30 seconds, send 2 more (total 5 within window)
      vi.advanceTimersByTime(30_000);

      for (let i = 0; i < 2; i++) {
        proxy(
          createRequest("/api/user/onboard", { ip, method: "POST" })
        );
      }

      // Should be blocked now (5 requests in the last 60s)
      const blocked = proxy(
        createRequest("/api/user/onboard", { ip, method: "POST" })
      );
      expect(blocked.status).toBe(429);

      // Advance 31 seconds — the first 3 requests (at t=0) are now outside
      // the window. Only 2 remain (from t=30s).
      vi.advanceTimersByTime(31_000);

      const allowed = proxy(
        createRequest("/api/user/onboard", { ip, method: "POST" })
      );
      expect(allowed.status).not.toBe(429);
    });
  });
});
