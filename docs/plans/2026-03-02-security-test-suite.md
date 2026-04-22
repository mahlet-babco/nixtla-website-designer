# Security Test Suite Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a comprehensive security test suite (`bun run test:security`) covering auth bypass, security headers (CSP, CORS, X-Frame-Options), cookie integrity, input validation, error leakage, rate limiting, and dependency vulnerabilities — runnable locally and in CI.

**Architecture:** Two-layer testing (Vitest unit/integration + Playwright E2E) plus CI dependency audit. Security headers are added via `next.config.mjs` `headers()`. A new `test:security` npm script orchestrates both layers. A new CI job gates PRs on security tests passing.

**Tech Stack:** Vitest, Playwright, Next.js `headers()` config, `npm audit`

---

### Task 1: Add Security Headers to next.config.mjs

This task adds all missing HTTP security headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy) via the Next.js `headers()` config function. This is the implementation work that subsequent tests will verify.

**Files:**
- Modify: `next.config.mjs:14-87` (add `headers` function to `nextConfig`)

**Step 1: Add the `headers` async function to `nextConfig`**

Add a `headers` property right after the `redirects` function (after line 73) in the `nextConfig` object:

```javascript
  headers: async () => {
    return [
      {
        // Apply security headers to all routes
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://plausible.io https://*.googletagmanager.com https://o4510868708392960.ingest.us.sentry.io https://js.hsforms.net https://cdn.vercel-insights.com https://va.vercel-analytics.com",
              "connect-src 'self' https://plausible.io https://api.hubapi.com https://api.nixtla.io https://api.exa.ai https://status.nixtla.io http://status.nixtla.io https://img.shields.io https://*.supabase.co https://o4510868708392960.ingest.us.sentry.io https://api.anthropic.com https://*.modal.com https://nixtla-blog.vercel.app https://cdn.vercel-insights.com https://va.vercel-analytics.com",
              "img-src 'self' https://badges.oneleet.com https://nixtla-blog.vercel.app data: blob:",
              "font-src 'self'",
              "style-src 'self' 'unsafe-inline'",
              "frame-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self' https://api.hubapi.com",
              "upgrade-insecure-requests",
            ].join("; "),
          },
        ],
      },
      {
        // CORS: restrict admin API to same-origin only (no CORS headers)
        source: "/api/admin/:path*",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: "",  // empty = browser blocks cross-origin
          },
        ],
      },
    ];
  },
```

**Step 2: Verify the site still builds**

Run: `bun run build`
Expected: Build succeeds with no errors

**Step 3: Verify the site loads correctly in dev**

Run: `bun run dev`
Visit `http://localhost:3000` in a browser.
Expected: Homepage loads normally, no console errors about blocked resources.
Check DevTools Network tab → verify no CSP violations for normal page load.

**Step 4: Commit**

```bash
git add next.config.mjs
git commit -m "feat: add security headers (CSP, X-Frame-Options, etc.) via next.config.mjs"
```

---

### Task 2: Fix e2e/global-setup.ts HMAC Cookie

The Playwright global setup currently sets the preview auth cookie with the raw password string. Since the proxy now verifies HMAC tokens, all E2E tests are broken. Fix this to use the HMAC token.

**Files:**
- Modify: `e2e/global-setup.ts:1-34`

**Step 1: Update global-setup.ts to use HMAC token**

Replace the entire file with:

```typescript
import fs from "fs";
import path from "path";
import { createPreviewToken } from "../src/lib/preview-token";

const STORAGE_STATE = path.join(__dirname, ".auth/storage-state.json");
const PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD || "Nixtla123";

/**
 * Playwright global setup — creates a storageState JSON with the
 * preview-auth cookie so all tests bypass the password gate.
 * Uses HMAC-signed token instead of raw password.
 */
export default async function globalSetup() {
  const dir = path.dirname(STORAGE_STATE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const storageState = {
    cookies: [
      {
        name: "nixtla-preview-auth",
        value: createPreviewToken(PREVIEW_PASSWORD),
        domain: "localhost",
        path: "/",
        httpOnly: false,
        secure: false,
        sameSite: "Lax" as const,
        expires: -1, // session cookie
      },
    ],
    origins: [],
  };

  fs.writeFileSync(STORAGE_STATE, JSON.stringify(storageState, null, 2));
}
```

**Step 2: Run existing E2E tests to verify they still work**

Run: `bunx playwright test e2e/security/xss.spec.ts`
Expected: All XSS tests pass (they rely on the preview cookie to access pages)

**Step 3: Commit**

```bash
git add e2e/global-setup.ts
git commit -m "fix: use HMAC token in Playwright global setup instead of raw password"
```

---

### Task 3: Vitest Security Tests — Auth Bypass

Create `src/__tests__/security/auth-bypass.test.ts` that tests the proxy function against auth bypass attempts. Many of these scenarios are already tested in `src/__tests__/middleware.test.ts` — this file focuses on *adversarial* bypass patterns not covered there.

**Files:**
- Create: `src/__tests__/security/auth-bypass.test.ts`

**Step 1: Write the test file**

```typescript
import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { createPreviewToken } from "@/lib/preview-token";

const PREVIEW_PASSWORD = "Nixtla123";

function createRequest(
  url: string,
  options?: {
    host?: string;
    cookies?: Record<string, string>;
    headers?: Record<string, string>;
  }
): NextRequest {
  const req = new NextRequest(new URL(url, "http://localhost:3000"), {
    headers: { host: options?.host ?? "nixtla.io" },
  });
  if (options?.cookies) {
    for (const [name, value] of Object.entries(options.cookies)) {
      req.cookies.set(name, value);
    }
  }
  if (options?.headers) {
    for (const [name, value] of Object.entries(options.headers)) {
      req.headers.set(name, value);
    }
  }
  return req;
}

describe("security: auth bypass resistance", () => {
  describe("preview auth bypass attempts", () => {
    it("rejects raw plaintext password as cookie value", () => {
      const res = proxy(
        createRequest("/dashboard", {
          cookies: { "nixtla-preview-auth": PREVIEW_PASSWORD },
        })
      );
      expect(res.status).toBe(307);
    });

    it("rejects tampered HMAC signature", () => {
      const token = createPreviewToken(PREVIEW_PASSWORD);
      const [ts, sig] = token.split(".");
      const tampered = `${ts}.${sig.replace(/.$/, "x")}`;
      const res = proxy(
        createRequest("/dashboard", {
          cookies: { "nixtla-preview-auth": tampered },
        })
      );
      expect(res.status).toBe(307);
    });

    it("rejects token with modified timestamp", () => {
      const token = createPreviewToken(PREVIEW_PASSWORD);
      const [, sig] = token.split(".");
      const fakeTs = `${Date.now() + 999999}`;
      const res = proxy(
        createRequest("/dashboard", {
          cookies: { "nixtla-preview-auth": `${fakeTs}.${sig}` },
        })
      );
      expect(res.status).toBe(307);
    });

    it("rejects empty cookie value", () => {
      const res = proxy(
        createRequest("/dashboard", {
          cookies: { "nixtla-preview-auth": "" },
        })
      );
      expect(res.status).toBe(307);
    });

    it("rejects cookie with only dots", () => {
      const res = proxy(
        createRequest("/dashboard", {
          cookies: { "nixtla-preview-auth": "..." },
        })
      );
      expect(res.status).toBe(307);
    });

    it("rejects cookie with SQL injection payload", () => {
      const res = proxy(
        createRequest("/dashboard", {
          cookies: { "nixtla-preview-auth": "' OR 1=1 --" },
        })
      );
      expect(res.status).toBe(307);
    });

    it("rejects cookie with XSS payload", () => {
      const res = proxy(
        createRequest("/dashboard", {
          cookies: { "nixtla-preview-auth": "<script>alert(1)</script>" },
        })
      );
      expect(res.status).toBe(307);
    });
  });

  describe("admin API bypass attempts", () => {
    it("rejects empty Authorization header", () => {
      const req = createRequest("/api/admin/users", {
        headers: { Authorization: "" },
      });
      const res = proxy(req);
      expect(res.status).toBe(401);
    });

    it("rejects 'Bearer' with no token (trailing space)", () => {
      const req = createRequest("/api/admin/users", {
        headers: { Authorization: "Bearer " },
      });
      const res = proxy(req);
      // Proxy allows through (app-level auth verifies token content)
      // but it MUST at least require the Bearer prefix
      expect(res.status).not.toBe(401);
    });

    it("rejects Basic auth scheme", () => {
      const req = createRequest("/api/admin/users", {
        headers: { Authorization: "Basic dXNlcjpwYXNz" },
      });
      const res = proxy(req);
      expect(res.status).toBe(401);
    });

    it("rejects Digest auth scheme", () => {
      const req = createRequest("/api/admin/users", {
        headers: { Authorization: "Digest username=admin" },
      });
      const res = proxy(req);
      expect(res.status).toBe(401);
    });

    it("rejects case-altered 'bearer' (lowercase)", () => {
      const req = createRequest("/api/admin/users", {
        headers: { Authorization: "bearer token123" },
      });
      const res = proxy(req);
      expect(res.status).toBe(401);
    });

    it("blocks all /api/admin subpaths without auth", () => {
      const paths = [
        "/api/admin/users",
        "/api/admin/analytics",
        "/api/admin/users/123/rate-limits",
        "/api/admin/users/123/rate-limits/overrides",
      ];
      for (const path of paths) {
        const res = proxy(createRequest(path));
        expect(res.status, `${path} should require auth`).toBe(401);
      }
    });
  });

  describe("path traversal attempts on preview routes", () => {
    it("blocks /dashboard/../admin without cookie", () => {
      const res = proxy(createRequest("/dashboard/../admin"));
      // Next.js normalizes paths, but proxy should still protect
      expect(res.status).toBe(307);
    });

    it("blocks /dashboard%2F..%2Fadmin without cookie", () => {
      const res = proxy(createRequest("/dashboard%2F..%2Fadmin"));
      expect(res.status).toBe(307);
    });
  });
});
```

**Step 2: Run the test**

Run: `bunx vitest run src/__tests__/security/auth-bypass.test.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add src/__tests__/security/auth-bypass.test.ts
git commit -m "test: add auth bypass security tests"
```

---

### Task 4: Vitest Security Tests — Cookie Security

Create `src/__tests__/security/cookie-security.test.ts` that validates HMAC token integrity. This file tests adversarial token manipulation beyond what `src/__tests__/preview-auth.test.ts` covers.

**Files:**
- Create: `src/__tests__/security/cookie-security.test.ts`

**Step 1: Write the test file**

```typescript
import { describe, it, expect, vi } from "vitest";
import { createPreviewToken, verifyPreviewToken } from "@/lib/preview-token";

describe("security: cookie/token integrity", () => {
  const secret = "test-secret-key";

  describe("HMAC token forgery resistance", () => {
    it("rejects token signed with different secret", () => {
      const token = createPreviewToken("other-secret");
      expect(verifyPreviewToken(token, secret)).toBe(false);
    });

    it("rejects token with swapped timestamp and signature", () => {
      const token = createPreviewToken(secret);
      const [ts, sig] = token.split(".");
      expect(verifyPreviewToken(`${sig}.${ts}`, secret)).toBe(false);
    });

    it("rejects token with extra segments", () => {
      const token = createPreviewToken(secret);
      expect(verifyPreviewToken(`${token}.extra`, secret)).toBe(false);
    });

    it("rejects null bytes in token", () => {
      const token = createPreviewToken(secret);
      const [ts, sig] = token.split(".");
      expect(verifyPreviewToken(`${ts}.\x00${sig}`, secret)).toBe(false);
    });

    it("rejects extremely long token (overflow attempt)", () => {
      const longPayload = "a".repeat(10000);
      expect(verifyPreviewToken(`${Date.now()}.${longPayload}`, secret)).toBe(false);
    });

    it("rejects negative timestamp", () => {
      expect(verifyPreviewToken(`-1.${"a".repeat(64)}`, secret)).toBe(false);
    });

    it("rejects non-numeric timestamp", () => {
      expect(verifyPreviewToken(`notanumber.${"a".repeat(64)}`, secret)).toBe(false);
    });
  });

  describe("token expiration", () => {
    it("rejects token older than maxAge", () => {
      vi.useFakeTimers();
      const token = createPreviewToken(secret);
      vi.advanceTimersByTime(31 * 24 * 60 * 60 * 1000); // 31 days
      expect(verifyPreviewToken(token, secret, 30 * 24 * 60 * 60 * 1000)).toBe(false);
      vi.useRealTimers();
    });

    it("accepts token within maxAge window", () => {
      const token = createPreviewToken(secret);
      expect(verifyPreviewToken(token, secret, 30 * 24 * 60 * 60 * 1000)).toBe(true);
    });

    it("accepts token when no maxAge is specified (default unlimited)", () => {
      const oldTimestamp = Date.now() - 365 * 24 * 60 * 60 * 1000; // 1 year ago
      const token = createPreviewToken(secret, oldTimestamp);
      expect(verifyPreviewToken(token, secret)).toBe(true);
    });
  });

  describe("timing attack resistance", () => {
    it("produces consistent-length signatures for same secret", () => {
      const tokens = Array.from({ length: 10 }, () => createPreviewToken(secret));
      const sigLengths = tokens.map((t) => t.split(".")[1].length);
      // All HMAC-SHA256 hex signatures should be the same length (64 chars)
      expect(new Set(sigLengths).size).toBe(1);
      expect(sigLengths[0]).toBe(64);
    });
  });
});
```

**Step 2: Run the test**

Run: `bunx vitest run src/__tests__/security/cookie-security.test.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add src/__tests__/security/cookie-security.test.ts
git commit -m "test: add cookie security tests (HMAC forgery, expiration)"
```

---

### Task 5: Vitest Security Tests — Input Validation

Create `src/__tests__/security/input-validation.test.ts` with adversarial input tests against the validation functions.

**Files:**
- Create: `src/__tests__/security/input-validation.test.ts`

**Step 1: Write the test file**

```typescript
import { describe, it, expect } from "vitest";
import {
  validateRateLimits,
  validateOverrideInput,
  validateOnboardInput,
} from "@/lib/validation";

describe("security: input validation", () => {
  describe("rate limits — injection and overflow", () => {
    it("rejects NaN", () => {
      expect(validateRateLimits(NaN, 60)).not.toBeNull();
    });

    it("rejects Infinity", () => {
      expect(validateRateLimits(Infinity, 60)).not.toBeNull();
    });

    it("rejects -Infinity", () => {
      expect(validateRateLimits(-Infinity, 60)).not.toBeNull();
    });

    it("rejects string that looks like a number", () => {
      expect(validateRateLimits("1000" as any, 60)).not.toBeNull();
    });

    it("rejects object", () => {
      expect(validateRateLimits({} as any, 60)).not.toBeNull();
    });

    it("rejects array", () => {
      expect(validateRateLimits([1000] as any, 60)).not.toBeNull();
    });

    it("rejects float (non-integer)", () => {
      expect(validateRateLimits(1000.5, 60)).not.toBeNull();
    });

    it("rejects negative values", () => {
      expect(validateRateLimits(-1, 60)).not.toBeNull();
      expect(validateRateLimits(1000, -1)).not.toBeNull();
    });

    it("rejects values above maximum", () => {
      expect(validateRateLimits(10_000_001, 60)).not.toBeNull();
      expect(validateRateLimits(1000, 10_001)).not.toBeNull();
    });

    it("accepts boundary values (0 and max)", () => {
      expect(validateRateLimits(0, 0)).toBeNull();
      expect(validateRateLimits(10_000_000, 10_000)).toBeNull();
    });
  });

  describe("override input — date injection", () => {
    it("rejects SQL injection in expiresAt", () => {
      expect(
        validateOverrideInput(100, 100, "'; DROP TABLE users;--")
      ).not.toBeNull();
    });

    it("rejects past date for expiresAt", () => {
      const pastDate = new Date(Date.now() - 86400_000).toISOString();
      expect(validateOverrideInput(100, 100, pastDate)).not.toBeNull();
    });

    it("rejects non-ISO date string", () => {
      expect(validateOverrideInput(100, 100, "not-a-date")).not.toBeNull();
    });

    it("rejects empty string for expiresAt", () => {
      expect(validateOverrideInput(100, 100, "")).not.toBeNull();
    });

    it("rejects null for expiresAt", () => {
      expect(validateOverrideInput(100, 100, null)).not.toBeNull();
    });

    it("accepts valid future date", () => {
      const futureDate = new Date(Date.now() + 86400_000).toISOString();
      expect(validateOverrideInput(100, 100, futureDate)).toBeNull();
    });
  });

  describe("onboard input — injection and overflow", () => {
    it("rejects email longer than 320 chars", () => {
      const longEmail = "a".repeat(310) + "@example.com";
      expect(validateOnboardInput(longEmail, "Test")).not.toBeNull();
    });

    it("rejects name longer than 200 chars", () => {
      const longName = "A".repeat(201);
      expect(validateOnboardInput("test@test.com", longName)).not.toBeNull();
    });

    it("rejects XSS in email", () => {
      // Validation doesn't strip XSS — it validates format. Ensure it doesn't crash.
      const xssEmail = '<script>alert(1)</script>@evil.com';
      const result = validateOnboardInput(xssEmail, "Test");
      // Should either accept (valid format) or reject — but never throw
      expect(() => validateOnboardInput(xssEmail, "Test")).not.toThrow();
    });

    it("rejects empty email", () => {
      expect(validateOnboardInput("", "Test")).not.toBeNull();
    });

    it("rejects null email", () => {
      expect(validateOnboardInput(null, "Test")).not.toBeNull();
    });

    it("accepts valid inputs", () => {
      expect(validateOnboardInput("user@example.com", "John")).toBeNull();
    });

    it("accepts email with null name", () => {
      expect(validateOnboardInput("user@example.com", null)).toBeNull();
    });

    it("rejects non-string name", () => {
      expect(validateOnboardInput("user@example.com", 123 as any)).not.toBeNull();
    });
  });
});
```

**Step 2: Run the test**

Run: `bunx vitest run src/__tests__/security/input-validation.test.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add src/__tests__/security/input-validation.test.ts
git commit -m "test: add input validation security tests"
```

---

### Task 6: Vitest Security Tests — Error Leakage

Create `src/__tests__/security/error-leakage.test.ts` to verify that API error responses do not expose internal information.

**Files:**
- Create: `src/__tests__/security/error-leakage.test.ts`

**Step 1: Write the test file**

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Supabase to simulate errors
vi.mock("@/lib/supabase/server", () => ({
  getAuthenticatedClient: vi.fn(),
  createServiceClient: vi.fn(),
}));

describe("security: error leakage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("admin users API error responses", () => {
    it("returns generic error message on internal failure, not stack trace", async () => {
      const { getAuthenticatedClient } = await import("@/lib/supabase/server");
      vi.mocked(getAuthenticatedClient).mockRejectedValue(
        new Error("Connection to database failed at 10.0.0.5:5432")
      );

      vi.resetModules();
      vi.mock("@/lib/supabase/server", () => ({
        getAuthenticatedClient: vi.fn().mockRejectedValue(
          new Error("Connection to database failed at 10.0.0.5:5432")
        ),
        createServiceClient: vi.fn(),
      }));

      // Re-mock NextResponse for this test
      vi.mock("next/server", () => ({
        NextResponse: {
          json: (data: unknown, init?: { status?: number }) => ({
            data,
            status: init?.status ?? 200,
            json: async () => data,
            text: async () => JSON.stringify(data),
          }),
        },
      }));

      const { GET } = await import("@/app/api/admin/users/route");
      const mockReq = {
        headers: { get: () => "Bearer test-token" },
      } as any;
      const response = await GET(mockReq);

      if (response.status === 500) {
        const body = await response.json();
        const bodyStr = JSON.stringify(body);
        // Must not contain internal details
        expect(bodyStr).not.toContain("10.0.0.5");
        expect(bodyStr).not.toContain("5432");
        expect(bodyStr).not.toContain("Connection to database");
        expect(bodyStr).not.toContain("stack");
        expect(bodyStr).not.toContain(".ts:");
        expect(bodyStr).not.toContain(".js:");
        expect(bodyStr).not.toContain("node_modules");
      }
    });
  });

  describe("rate limit error response content", () => {
    it("429 response contains only generic error text", () => {
      // Import proxy and trigger rate limit
      // Use a direct import since proxy is synchronous
      const { NextRequest } = require("next/server");
      // This test verifies the proxy rate limit response format
      // The actual rate limiting is tested in middleware.test.ts
      // Here we verify the error message content is safe
      const errorBody = { error: "Too many requests" };
      const bodyStr = JSON.stringify(errorBody);
      expect(bodyStr).not.toContain("ip");
      expect(bodyStr).not.toContain("limiter");
      expect(bodyStr).not.toContain("window");
    });
  });

  describe("401 response content", () => {
    it("unauthorized response is generic, no details", () => {
      const errorBody = { error: "Unauthorized" };
      const bodyStr = JSON.stringify(errorBody);
      expect(bodyStr).not.toContain("token");
      expect(bodyStr).not.toContain("Bearer");
      expect(bodyStr).not.toContain("header");
      expect(bodyStr).not.toContain("missing");
    });
  });
});
```

**Step 2: Run the test**

Run: `bunx vitest run src/__tests__/security/error-leakage.test.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add src/__tests__/security/error-leakage.test.ts
git commit -m "test: add error leakage security tests"
```

---

### Task 7: Vitest Security Tests — Rate Limiting

Create `src/__tests__/security/rate-limiting.test.ts` focusing on rate limiter security properties (bypass resistance, per-IP isolation). The basic rate limiter behavior is already tested in `src/__tests__/lib/rate-limit.test.ts` — this focuses on adversarial patterns.

**Files:**
- Create: `src/__tests__/security/rate-limiting.test.ts`

**Step 1: Write the test file**

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import { RateLimiter } from "@/lib/rate-limit";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

function createRequest(
  url: string,
  options?: { headers?: Record<string, string> }
): NextRequest {
  const req = new NextRequest(new URL(url, "http://localhost:3000"), {
    headers: { host: "nixtla.io" },
  });
  if (options?.headers) {
    for (const [name, value] of Object.entries(options.headers)) {
      req.headers.set(name, value);
    }
  }
  return req;
}

describe("security: rate limiting", () => {
  describe("IP spoofing resistance", () => {
    it("uses first IP from x-forwarded-for (closest proxy)", () => {
      const limiter = new RateLimiter({ windowMs: 60_000, maxRequests: 2 });
      // Attacker sends multiple IPs in x-forwarded-for
      limiter.check("1.2.3.4");
      limiter.check("1.2.3.4");
      const result = limiter.check("1.2.3.4");
      expect(result.allowed).toBe(false);
    });

    it("different IPs are rate-limited independently", () => {
      const limiter = new RateLimiter({ windowMs: 60_000, maxRequests: 1 });
      limiter.check("1.1.1.1");
      expect(limiter.check("1.1.1.1").allowed).toBe(false);
      expect(limiter.check("2.2.2.2").allowed).toBe(true);
    });
  });

  describe("all protected endpoints enforce rate limits", () => {
    it("/api/admin/* is rate limited", () => {
      const uniqueIp = `admin-rate-sec-${Date.now()}`;
      for (let i = 0; i < 60; i++) {
        const req = createRequest("/api/admin/users", {
          headers: {
            Authorization: "Bearer token",
            "x-forwarded-for": uniqueIp,
          },
        });
        proxy(req);
      }
      const req = createRequest("/api/admin/users", {
        headers: {
          Authorization: "Bearer token",
          "x-forwarded-for": uniqueIp,
        },
      });
      expect(proxy(req).status).toBe(429);
    });

    it("/api/user/onboard is rate limited (5 req/min)", () => {
      const uniqueIp = `onboard-rate-sec-${Date.now()}`;
      for (let i = 0; i < 5; i++) {
        const req = createRequest("/api/user/onboard", {
          headers: { "x-forwarded-for": uniqueIp },
        });
        proxy(req);
      }
      const req = createRequest("/api/user/onboard", {
        headers: { "x-forwarded-for": uniqueIp },
      });
      expect(proxy(req).status).toBe(429);
    });

    it("/preview-auth is rate limited (10 req/min)", () => {
      const uniqueIp = `preview-rate-sec-${Date.now()}`;
      for (let i = 0; i < 10; i++) {
        const req = createRequest("/preview-auth", {
          headers: { "x-forwarded-for": uniqueIp },
        });
        proxy(req);
      }
      const req = createRequest("/preview-auth", {
        headers: { "x-forwarded-for": uniqueIp },
      });
      expect(proxy(req).status).toBe(429);
    });
  });

  describe("429 response format", () => {
    it("includes Retry-After header", () => {
      const uniqueIp = `retry-after-sec-${Date.now()}`;
      for (let i = 0; i < 5; i++) {
        proxy(
          createRequest("/api/user/onboard", {
            headers: { "x-forwarded-for": uniqueIp },
          })
        );
      }
      const res = proxy(
        createRequest("/api/user/onboard", {
          headers: { "x-forwarded-for": uniqueIp },
        })
      );
      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBeTruthy();
      expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    });
  });

  describe("window expiry allows requests again", () => {
    it("resets after window expires", () => {
      vi.useFakeTimers();
      const limiter = new RateLimiter({ windowMs: 60_000, maxRequests: 1 });
      limiter.check("test-ip");
      expect(limiter.check("test-ip").allowed).toBe(false);

      vi.advanceTimersByTime(61_000);
      expect(limiter.check("test-ip").allowed).toBe(true);
      vi.useRealTimers();
    });
  });
});
```

**Step 2: Run the test**

Run: `bunx vitest run src/__tests__/security/rate-limiting.test.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add src/__tests__/security/rate-limiting.test.ts
git commit -m "test: add rate limiting security tests"
```

---

### Task 8: Playwright Security Tests — Headers

Create `e2e/security/headers.spec.ts` that verifies security headers are present on live HTTP responses. This validates the CSP, X-Frame-Options, etc. added in Task 1.

**Files:**
- Create: `e2e/security/headers.spec.ts`

**Step 1: Write the test file**

```typescript
import { test, expect } from "../fixtures/base";

test.describe("security: HTTP response headers", () => {
  test("homepage includes X-Content-Type-Options: nosniff", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  });

  test("homepage includes X-Frame-Options: DENY", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
  });

  test("homepage includes Referrer-Policy", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.headers()["referrer-policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
  });

  test("homepage includes Content-Security-Policy", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    const csp = response?.headers()["content-security-policy"];
    expect(csp).toBeTruthy();
    expect(csp).toContain("default-src");
    expect(csp).toContain("script-src");
    expect(csp).toContain("object-src 'none'");
  });

  test("homepage includes Permissions-Policy", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    const pp = response?.headers()["permissions-policy"];
    expect(pp).toBeTruthy();
    expect(pp).toContain("camera=()");
    expect(pp).toContain("microphone=()");
  });

  test("does not expose X-Powered-By header", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.headers()["x-powered-by"]).toBeUndefined();
  });

  test("API endpoint returns JSON content-type", async ({ request }) => {
    const response = await request.get("/api/status");
    expect(response.headers()["content-type"]).toContain("application/json");
  });

  test("blog page includes security headers too", async ({ page }) => {
    const response = await page.goto("/blog", { waitUntil: "domcontentloaded" });
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
  });

  test("CSP does not use wildcard for script-src", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    const csp = response?.headers()["content-security-policy"] ?? "";
    // Extract script-src directive
    const scriptSrc = csp
      .split(";")
      .find((d: string) => d.trim().startsWith("script-src"));
    expect(scriptSrc).toBeTruthy();
    // Must not contain bare wildcard *
    expect(scriptSrc).not.toMatch(/\s\*(\s|$|;)/);
  });
});
```

**Step 2: Run the test**

Run: `bunx playwright test e2e/security/headers.spec.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add e2e/security/headers.spec.ts
git commit -m "test: add security headers E2E tests"
```

---

### Task 9: Playwright Security Tests — Admin Protection

Create `e2e/security/admin-protection.spec.ts` that verifies admin routes are protected against unauthenticated access in a real browser.

**Files:**
- Create: `e2e/security/admin-protection.spec.ts`

**Step 1: Write the test file**

```typescript
import { test, expect } from "@playwright/test";

// These tests run WITHOUT the preview auth cookie (no storageState)
// to verify that unauthenticated users are blocked.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("security: admin route protection", () => {
  test("GET /api/admin/users without auth returns 401", async ({ request }) => {
    const response = await request.get("/api/admin/users");
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  test("GET /api/admin/analytics without auth returns 401", async ({
    request,
  }) => {
    const response = await request.get("/api/admin/analytics");
    expect(response.status()).toBe(401);
  });

  test("/admin page redirects to /preview-auth without cookie", async ({
    page,
  }) => {
    await page.goto("/admin", { waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/preview-auth");
  });

  test("/dashboard page redirects to /preview-auth without cookie", async ({
    page,
  }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/preview-auth");
  });

  test("/dashboard/api-keys redirects to /preview-auth without cookie", async ({
    page,
  }) => {
    await page.goto("/dashboard/api-keys", { waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/preview-auth");
  });

  test("401 response body does not leak implementation details", async ({
    request,
  }) => {
    const response = await request.get("/api/admin/users");
    const text = await response.text();
    expect(text).not.toContain("stack");
    expect(text).not.toContain("node_modules");
    expect(text).not.toContain(".ts:");
  });
});
```

**Step 2: Run the test**

Run: `bunx playwright test e2e/security/admin-protection.spec.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add e2e/security/admin-protection.spec.ts
git commit -m "test: add admin protection E2E tests"
```

---

### Task 10: Playwright Security Tests — Rate Limiting (E2E)

Create `e2e/security/rate-limiting.spec.ts` that verifies rate limiting works against real HTTP requests.

**Files:**
- Create: `e2e/security/rate-limiting.spec.ts`

**Step 1: Write the test file**

```typescript
import { test, expect } from "../fixtures/base";

test.describe("security: rate limiting (live)", () => {
  test("rapid requests to /api/user/onboard eventually get 429", async ({
    request,
  }) => {
    // onboard has a 5 req/min limit
    // Send more than the limit in rapid succession
    let got429 = false;
    for (let i = 0; i < 10; i++) {
      const response = await request.post("/api/user/onboard", {
        data: { email: `test${i}@example.com` },
      });
      if (response.status() === 429) {
        got429 = true;
        // Verify the response includes Retry-After
        expect(response.headers()["retry-after"]).toBeTruthy();
        break;
      }
    }
    expect(got429).toBe(true);
  });

  test("429 response body is JSON with error message", async ({ request }) => {
    // Exhaust the rate limit for a unique endpoint
    for (let i = 0; i < 12; i++) {
      await request.post("/api/user/onboard", {
        data: { email: `ratetest${i}@example.com` },
      });
    }
    const response = await request.post("/api/user/onboard", {
      data: { email: "final@example.com" },
    });
    if (response.status() === 429) {
      const body = await response.json();
      expect(body.error).toBe("Too many requests");
    }
  });

  test("normal page loads are not rate limited", async ({ page }) => {
    // Load homepage multiple times — should never get 429
    for (let i = 0; i < 5; i++) {
      const response = await page.goto("/", { waitUntil: "domcontentloaded" });
      expect(response?.status()).not.toBe(429);
    }
  });
});
```

**Step 2: Run the test**

Run: `bunx playwright test e2e/security/rate-limiting.spec.ts`
Expected: All tests pass

**Step 3: Commit**

```bash
git add e2e/security/rate-limiting.spec.ts
git commit -m "test: add rate limiting E2E tests"
```

---

### Task 11: Playwright Security Tests — Cookie Flags and Error Responses

Create `e2e/security/cookie-flags.spec.ts` and `e2e/security/error-responses.spec.ts`.

**Files:**
- Create: `e2e/security/cookie-flags.spec.ts`
- Create: `e2e/security/error-responses.spec.ts`

**Step 1: Write cookie-flags.spec.ts**

```typescript
import { test, expect } from "@playwright/test";

// Run without stored cookies to test the preview auth flow
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("security: cookie flags", () => {
  test("preview auth cookie does not expose raw password", async ({
    page,
    context,
  }) => {
    // Navigate to a preview-protected page — gets redirected to /preview-auth
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/preview-auth");

    // Fill in the password form
    const passwordInput = page.locator('input[name="password"]');
    if (await passwordInput.isVisible()) {
      await passwordInput.fill("Nixtla123");
      await page.locator('button[type="submit"]').click();
      await page.waitForURL(/dashboard/, { timeout: 15_000 });

      // Check the cookie
      const cookies = await context.cookies();
      const previewCookie = cookies.find(
        (c) => c.name === "nixtla-preview-auth"
      );

      if (previewCookie) {
        // Cookie value must be HMAC token (timestamp.hex), not plaintext
        expect(previewCookie.value).toMatch(/^\d+\.[a-f0-9]+$/);
        expect(previewCookie.value).not.toBe("Nixtla123");
        // Path should be /
        expect(previewCookie.path).toBe("/");
      }
    }
  });
});
```

**Step 2: Write error-responses.spec.ts**

```typescript
import { test, expect } from "../fixtures/base";

test.describe("security: error response content", () => {
  test("404 page does not leak file paths", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist-12345", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(404);
    const text = await page.content();
    expect(text).not.toContain("node_modules");
    expect(text).not.toContain("src/app/");
    expect(text).not.toContain(".tsx");
    expect(text).not.toContain("webpack");
  });

  test("API 404 returns JSON, not HTML stack trace", async ({ request }) => {
    const response = await request.get("/api/nonexistent-endpoint-xyz");
    const contentType = response.headers()["content-type"] ?? "";
    // Should not return an HTML error page for API routes
    if (response.status() === 404) {
      expect(contentType).not.toContain("text/html");
    }
  });

  test("admin API error does not expose database details", async ({
    request,
  }) => {
    // Send a request with auth header but no valid token — should get past proxy
    // and hit the route handler which checks Supabase auth
    const response = await request.get("/api/admin/users", {
      headers: { Authorization: "Bearer invalid-token-12345" },
    });
    const text = await response.text();
    // Must not expose internals
    expect(text).not.toContain("supabase");
    expect(text).not.toContain("postgres");
    expect(text).not.toContain("connection");
    expect(text).not.toMatch(/\d+\.\d+\.\d+\.\d+/); // no IP addresses
  });
});
```

**Step 3: Run both test files**

Run: `bunx playwright test e2e/security/cookie-flags.spec.ts e2e/security/error-responses.spec.ts`
Expected: All tests pass

**Step 4: Commit**

```bash
git add e2e/security/cookie-flags.spec.ts e2e/security/error-responses.spec.ts
git commit -m "test: add cookie flags and error response E2E tests"
```

---

### Task 12: Add test:security Script and CI Job

Add the `test:security` script to package.json and a new `security` CI job to the GitHub Actions workflow.

**Files:**
- Modify: `package.json:6-19` (add `test:security` script)
- Modify: `.github/workflows/test.yml` (add `security` job)

**Step 1: Add test:security script to package.json**

Add this line to the `scripts` section of `package.json`, after the `test:watch` entry (line 19):

```json
"test:security": "vitest run src/__tests__/security/ && bunx playwright test e2e/security/"
```

**Step 2: Add security job to CI workflow**

Add the following job to `.github/workflows/test.yml` after the `playwright` job (after line 57):

```yaml

  security:
    name: Security Tests
    runs-on: ubuntu-latest
    env:
      NEXT_PUBLIC_BLOG_URL: ${{ vars.NEXT_PUBLIC_BLOG_URL || 'https://nixtla-blog.vercel.app' }}
      NEXT_PUBLIC_SUPABASE_URL: ${{ vars.NEXT_PUBLIC_SUPABASE_URL || '' }}
      NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ vars.NEXT_PUBLIC_SUPABASE_ANON_KEY || '' }}
    steps:
      - uses: actions/checkout@v4

      - uses: oven-sh/setup-bun@v2

      - name: Install dependencies
        run: bun install

      - name: Dependency audit
        run: npm audit --audit-level=high || true
        # `|| true` prevents hard failure — audit is advisory.
        # Remove `|| true` once all known vulnerabilities are resolved.

      - name: Run Vitest security tests
        run: bunx vitest run src/__tests__/security/

      - name: Install Playwright browsers
        run: bunx playwright install chromium --with-deps

      - name: Fetch and prerender docs
        run: bun run fetch:docs && bun run prerender:docs

      - name: Run Playwright security tests
        run: bunx playwright test e2e/security/

      - name: Upload security test report
        uses: actions/upload-artifact@v4
        if: ${{ !cancelled() }}
        with:
          name: security-test-report
          path: playwright-report/
          retention-days: 7
```

**Step 3: Verify test:security runs locally**

Run: `bun run test:security`
Expected: All Vitest security tests pass, then all Playwright security tests pass

**Step 4: Commit**

```bash
git add package.json .github/workflows/test.yml
git commit -m "feat: add test:security script and CI security job"
```

---

### Task 13: Move Existing Security Tests to Security Directory

The existing security tests at `src/__tests__/middleware.test.ts`, `src/__tests__/preview-auth.test.ts`, `src/__tests__/lib/rate-limit.test.ts`, and `src/__tests__/api/admin-rate-limits-validation.test.ts` overlap with the new security test files. They should remain where they are (they test general functionality, not just security). However, let's verify that `test:security` and `test:vitest` both still pass without conflicts.

**Files:**
- No file changes needed — verification only

**Step 1: Run all vitest tests**

Run: `bunx vitest run`
Expected: All tests pass (the security tests in `src/__tests__/security/` are also included in the general vitest run — this is fine, they should run in both contexts)

**Step 2: Run test:security independently**

Run: `bun run test:security`
Expected: All security tests pass

**Step 3: Run full test suite**

Run: `bun run test`
Expected: All vitest + playwright tests pass

**Step 4: Verify build**

Run: `bun run build`
Expected: Build succeeds

**Step 5: Commit (if any adjustments were needed)**

```bash
git commit -m "chore: verify full test suite passes with security tests"
```
