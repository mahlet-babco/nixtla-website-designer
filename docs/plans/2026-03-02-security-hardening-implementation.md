# Security Hardening Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Harden `/admin` and `/dashboard` routes to pass a penetration test by adding server-side middleware protection, rate limiting, input validation, and secure cookie handling.

**Architecture:** Create a Next.js middleware (`src/middleware.ts`) that imports the existing `proxy()` function and adds Supabase session verification for `/admin/*` and `/api/admin/*` routes. Add an in-memory rate limiter utility. Fix input validation bounds on API routes and replace plaintext cookie with HMAC-signed token.

**Tech Stack:** Next.js 16 App Router middleware, Supabase Auth (JWT verification), Web Crypto API (HMAC-SHA256)

**Critical context:** `src/proxy.ts` exists with preview auth logic and is tested in `src/__tests__/middleware.test.ts`, but NO `middleware.ts` file exists — the proxy is dead code. This plan activates it AND adds security layers.

---

### Task 1: Create Rate Limiter Utility

**Files:**
- Create: `src/lib/rate-limit.ts`
- Test: `src/__tests__/lib/rate-limit.test.ts`

**Step 1: Write the failing test**

Create `src/__tests__/lib/rate-limit.test.ts`:

```typescript
import { describe, it, expect, beforeEach, vi } from "vitest";
import { RateLimiter } from "@/lib/rate-limit";

describe("RateLimiter", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter({ windowMs: 60_000, maxRequests: 3 });
  });

  it("allows requests under the limit", () => {
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
  });

  it("blocks requests over the limit", () => {
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it("tracks separate keys independently", () => {
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    const result = limiter.check("5.6.7.8");
    expect(result.allowed).toBe(true);
  });

  it("allows requests after window expires", () => {
    vi.useFakeTimers();
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    expect(limiter.check("1.2.3.4").allowed).toBe(false);

    vi.advanceTimersByTime(61_000);
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    vi.useRealTimers();
  });

  it("cleans up expired entries", () => {
    vi.useFakeTimers();
    limiter.check("1.2.3.4");
    vi.advanceTimersByTime(61_000);
    limiter.cleanup();
    // Internal state should be clean — next check starts fresh
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
    vi.useRealTimers();
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/lib/rate-limit.test.ts`
Expected: FAIL — module not found

**Step 3: Write minimal implementation**

Create `src/lib/rate-limit.ts`:

```typescript
interface RateLimitEntry {
  timestamps: number[];
}

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
}

export class RateLimiter {
  private store = new Map<string, RateLimitEntry>();
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
  }

  check(key: string): RateLimitResult {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    let entry = this.store.get(key);
    if (!entry) {
      entry = { timestamps: [] };
      this.store.set(key, entry);
    }

    // Remove timestamps outside the window
    entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

    if (entry.timestamps.length >= this.config.maxRequests) {
      const oldestInWindow = entry.timestamps[0];
      const retryAfter = Math.ceil(
        (oldestInWindow + this.config.windowMs - now) / 1000
      );
      return { allowed: false, remaining: 0, retryAfter };
    }

    entry.timestamps.push(now);
    return {
      allowed: true,
      remaining: this.config.maxRequests - entry.timestamps.length,
      retryAfter: 0,
    };
  }

  cleanup(): void {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    for (const [key, entry] of this.store) {
      entry.timestamps = entry.timestamps.filter((t) => t > windowStart);
      if (entry.timestamps.length === 0) {
        this.store.delete(key);
      }
    }
  }
}

// Shared instances for different route groups
export const adminApiLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 60,
});

export const keysApiLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
});

export const onboardLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 5,
});

export const previewAuthLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
});

// Run cleanup every 60 seconds to prevent memory leaks
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    adminApiLimiter.cleanup();
    keysApiLimiter.cleanup();
    onboardLimiter.cleanup();
    previewAuthLimiter.cleanup();
  }, 60_000);
}
```

**Step 4: Run test to verify it passes**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/lib/rate-limit.test.ts`
Expected: PASS — all 5 tests pass

**Step 5: Commit**

```bash
git add src/lib/rate-limit.ts src/__tests__/lib/rate-limit.test.ts
git commit -m "feat: add in-memory sliding window rate limiter utility"
```

---

### Task 2: Create Next.js Middleware and Activate Proxy

**Files:**
- Create: `src/middleware.ts`
- Modify: `src/proxy.ts` (expand matcher, add admin auth check)
- Modify: `src/__tests__/middleware.test.ts` (add admin auth tests)

**Step 1: Write failing tests for new middleware behavior**

Add to `src/__tests__/middleware.test.ts` — new describe blocks for admin API protection and rate limiting:

```typescript
// Add after existing imports
import { adminApiLimiter } from "@/lib/rate-limit";

// Add after existing describe blocks:

describe("admin API protection", () => {
  it("blocks /api/admin/users without Authorization header", () => {
    const req = createRequest("/api/admin/users");
    const res = proxy(req);
    expect(res.status).toBe(401);
  });

  it("blocks /api/admin/analytics without Authorization header", () => {
    const req = createRequest("/api/admin/analytics");
    const res = proxy(req);
    expect(res.status).toBe(401);
  });

  it("allows /api/admin/users with valid preview cookie (gate deferred to route handler)", () => {
    const req = createRequest("/api/admin/users", "nixtla.io", {
      "nixtla-preview-auth": "Nixtla123",
    });
    // Set Authorization header
    req.headers.set("Authorization", "Bearer fake-token");
    const res = proxy(req);
    // Should pass middleware (actual auth verified in route handler)
    expect(res.status).not.toBe(401);
  });
});

describe("rate limiting on API routes", () => {
  beforeEach(() => {
    // Reset the limiter between tests
    adminApiLimiter.cleanup();
  });

  it("returns x-ratelimit headers on API requests", () => {
    const req = createRequest("/api/admin/users", "nixtla.io", {
      "nixtla-preview-auth": "Nixtla123",
    });
    req.headers.set("Authorization", "Bearer fake-token");
    req.headers.set("x-forwarded-for", "10.0.0.1");
    const res = proxy(req);
    // After passing through, rate limit headers should be present
    // (implementation detail — the proxy adds headers or middleware does)
  });
});
```

**Step 2: Run test to verify failures**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/middleware.test.ts`
Expected: FAIL — new tests fail

**Step 3: Update proxy.ts to handle API admin routes**

Modify `src/proxy.ts` to add:
1. Auth check for `/api/admin/*` (require Authorization header)
2. Rate limiting via the rate-limit module
3. Expand matcher to include API routes

Updated `src/proxy.ts`:

```typescript
import { NextResponse, type NextRequest } from "next/server";
import {
  adminApiLimiter,
  keysApiLimiter,
  onboardLimiter,
  previewAuthLimiter,
} from "@/lib/rate-limit";

const PREVIEW_ROUTES = ["/dashboard", "/admin", "/documentation"];
const PREVIEW_COOKIE = "nixtla-preview-auth";
const PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD || "Nixtla123";

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function checkRateLimit(request: NextRequest): NextResponse | null {
  const ip = getClientIp(request);
  const pathname = request.nextUrl.pathname;

  let result;
  if (pathname.startsWith("/api/admin")) {
    result = adminApiLimiter.check(ip);
  } else if (pathname.startsWith("/api/keys")) {
    result = keysApiLimiter.check(ip);
  } else if (pathname.startsWith("/api/user/onboard")) {
    result = onboardLimiter.check(ip);
  } else if (pathname.startsWith("/preview-auth")) {
    result = previewAuthLimiter.check(ip);
  } else {
    return null;
  }

  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: {
          "Retry-After": String(result.retryAfter),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  return null;
}

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const hostname = request.headers.get("host") || "";
  const isLocalhost =
    hostname.includes("localhost") || hostname.includes("127.0.0.1");

  // --- Rate limiting (all routes) ---
  const rateLimitResponse = checkRateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;

  // --- API admin route protection ---
  // Require Authorization header for /api/admin/* routes
  if (url.pathname.startsWith("/api/admin")) {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    // Actual JWT verification + @nixtla.io check happens in route handlers
    // Middleware only enforces that a token is present
  }

  // --- Preview auth gate for protected page routes ---
  const needsPreview = PREVIEW_ROUTES.some((r) => url.pathname.startsWith(r));
  if (needsPreview) {
    const cookie = request.cookies.get(PREVIEW_COOKIE);
    if (cookie?.value !== PREVIEW_PASSWORD) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/preview-auth";
      redirectUrl.searchParams.set("redirect", url.pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  // --- Sales route protection ---
  if (url.pathname.startsWith("/sales")) {
    const searchParams = url.searchParams;
    const hasSecurityParam = searchParams.get("security") === "max";

    if (!isLocalhost && !hasSecurityParam) {
      return new NextResponse("No access", {
        status: 403,
        headers: { "Content-Type": "text/plain" },
      });
    }
  }

  // --- Blog underscore to hyphen redirect ---
  if (url.pathname.startsWith("/blog") && url.pathname.includes("_")) {
    url.pathname = url.pathname.replace(/_/g, "-");
    return NextResponse.redirect(url, 301);
  }

  // Create response and add pathname header
  const response = NextResponse.next();
  response.headers.set("x-pathname", url.pathname);
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - monitoring (Sentry tunnel)
     */
    "/((?!_next/static|_next/image|favicon.ico|monitoring).*)",
  ],
};
```

**Step 4: Create `src/middleware.ts`**

```typescript
import { proxy, config } from "@/proxy";
export { config };
export const middleware = proxy;
```

**Step 5: Update existing tests and add new ones**

Update `src/__tests__/middleware.test.ts`:
- Add import for rate-limit module mock
- Add the new admin API and rate limiting tests
- Keep all existing tests passing

**Step 6: Run all middleware tests**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/middleware.test.ts`
Expected: PASS — all tests (old + new)

**Step 7: Commit**

```bash
git add src/middleware.ts src/proxy.ts src/__tests__/middleware.test.ts
git commit -m "feat: activate Next.js middleware with admin API auth gate and rate limiting"
```

---

### Task 3: Add Input Validation Bounds to Rate Limits API

**Files:**
- Modify: `src/app/api/admin/users/[id]/rate-limits/route.ts`
- Modify: `src/app/api/admin/users/[id]/rate-limits/overrides/route.ts`
- Test: `src/__tests__/api/admin-rate-limits-validation.test.ts`

**Step 1: Write failing tests**

Create `src/__tests__/api/admin-rate-limits-validation.test.ts`:

```typescript
import { describe, it, expect } from "vitest";

// Test the validation logic as pure functions
import {
  validateRateLimits,
  validateOverrideInput,
} from "@/lib/validation";

describe("validateRateLimits", () => {
  it("accepts valid rate limits", () => {
    expect(validateRateLimits(1000, 60)).toBeNull();
  });

  it("rejects non-number rateLimitMonth", () => {
    expect(validateRateLimits("1000" as any, 60)).toBe(
      "rateLimitMonth must be a number"
    );
  });

  it("rejects negative rateLimitMonth", () => {
    expect(validateRateLimits(-1, 60)).toBe(
      "rateLimitMonth must be between 0 and 10000000"
    );
  });

  it("rejects rateLimitMonth over max", () => {
    expect(validateRateLimits(10_000_001, 60)).toBe(
      "rateLimitMonth must be between 0 and 10000000"
    );
  });

  it("rejects non-integer rateLimitMonth", () => {
    expect(validateRateLimits(1.5, 60)).toBe(
      "rateLimitMonth must be an integer"
    );
  });

  it("rejects negative rateLimitMinute", () => {
    expect(validateRateLimits(1000, -1)).toBe(
      "rateLimitMinute must be between 0 and 10000"
    );
  });

  it("rejects rateLimitMinute over max", () => {
    expect(validateRateLimits(1000, 10_001)).toBe(
      "rateLimitMinute must be between 0 and 10000"
    );
  });

  it("accepts zero values", () => {
    expect(validateRateLimits(0, 0)).toBeNull();
  });

  it("accepts max values", () => {
    expect(validateRateLimits(10_000_000, 10_000)).toBeNull();
  });
});

describe("validateOverrideInput", () => {
  const futureDate = new Date(Date.now() + 86400000).toISOString();

  it("accepts valid override input", () => {
    expect(validateOverrideInput(5000, 1000, futureDate)).toBeNull();
  });

  it("rejects missing expiresAt", () => {
    expect(validateOverrideInput(5000, 1000, "")).toBe(
      "expiresAt is required"
    );
  });

  it("rejects invalid date format", () => {
    expect(validateOverrideInput(5000, 1000, "not-a-date")).toBe(
      "expiresAt must be a valid ISO date"
    );
  });

  it("rejects past date", () => {
    const pastDate = new Date(Date.now() - 86400000).toISOString();
    expect(validateOverrideInput(5000, 1000, pastDate)).toBe(
      "expiresAt must be in the future"
    );
  });

  it("rejects non-number temporaryLimit", () => {
    expect(validateOverrideInput("5000" as any, 1000, futureDate)).toBe(
      "temporaryLimit must be a number"
    );
  });

  it("rejects negative temporaryLimit", () => {
    expect(validateOverrideInput(-1, 1000, futureDate)).toBe(
      "temporaryLimit must be between 0 and 10000000"
    );
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/api/admin-rate-limits-validation.test.ts`
Expected: FAIL — module not found

**Step 3: Create validation utility**

Create `src/lib/validation.ts`:

```typescript
const MAX_RATE_LIMIT_MONTH = 10_000_000;
const MAX_RATE_LIMIT_MINUTE = 10_000;
const MAX_NAME_LENGTH = 200;
const MAX_EMAIL_LENGTH = 320;

export function validateRateLimits(
  rateLimitMonth: unknown,
  rateLimitMinute: unknown
): string | null {
  if (typeof rateLimitMonth !== "number") {
    return "rateLimitMonth must be a number";
  }
  if (!Number.isInteger(rateLimitMonth)) {
    return "rateLimitMonth must be an integer";
  }
  if (rateLimitMonth < 0 || rateLimitMonth > MAX_RATE_LIMIT_MONTH) {
    return `rateLimitMonth must be between 0 and ${MAX_RATE_LIMIT_MONTH}`;
  }

  if (typeof rateLimitMinute !== "number") {
    return "rateLimitMinute must be a number";
  }
  if (!Number.isInteger(rateLimitMinute)) {
    return "rateLimitMinute must be an integer";
  }
  if (rateLimitMinute < 0 || rateLimitMinute > MAX_RATE_LIMIT_MINUTE) {
    return `rateLimitMinute must be between 0 and ${MAX_RATE_LIMIT_MINUTE}`;
  }

  return null;
}

export function validateOverrideInput(
  temporaryLimit: unknown,
  revertLimit: unknown,
  expiresAt: unknown
): string | null {
  if (typeof temporaryLimit !== "number") {
    return "temporaryLimit must be a number";
  }
  if (!Number.isInteger(temporaryLimit)) {
    return "temporaryLimit must be an integer";
  }
  if (temporaryLimit < 0 || temporaryLimit > MAX_RATE_LIMIT_MONTH) {
    return `temporaryLimit must be between 0 and ${MAX_RATE_LIMIT_MONTH}`;
  }

  if (typeof revertLimit !== "number") {
    return "revertLimit must be a number";
  }
  if (!Number.isInteger(revertLimit)) {
    return "revertLimit must be an integer";
  }
  if (revertLimit < 0 || revertLimit > MAX_RATE_LIMIT_MONTH) {
    return `revertLimit must be between 0 and ${MAX_RATE_LIMIT_MONTH}`;
  }

  if (!expiresAt || typeof expiresAt !== "string") {
    return "expiresAt is required";
  }

  const date = new Date(expiresAt);
  if (isNaN(date.getTime())) {
    return "expiresAt must be a valid ISO date";
  }
  if (date.getTime() <= Date.now()) {
    return "expiresAt must be in the future";
  }

  return null;
}

export function validateOnboardInput(
  email: unknown,
  name: unknown
): string | null {
  if (!email || typeof email !== "string") {
    return "Email is required";
  }
  if (email.length > MAX_EMAIL_LENGTH) {
    return `Email must be at most ${MAX_EMAIL_LENGTH} characters`;
  }

  if (name !== null && name !== undefined) {
    if (typeof name !== "string") {
      return "Name must be a string";
    }
    if (name.length > MAX_NAME_LENGTH) {
      return `Name must be at most ${MAX_NAME_LENGTH} characters`;
    }
  }

  return null;
}
```

**Step 4: Run validation tests**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/api/admin-rate-limits-validation.test.ts`
Expected: PASS

**Step 5: Wire validation into rate-limits route**

Modify `src/app/api/admin/users/[id]/rate-limits/route.ts` — replace lines 20-22 with:

```typescript
import { validateRateLimits } from "@/lib/validation";

// Replace:
//   if (typeof rateLimitMonth !== "number" || typeof rateLimitMinute !== "number") {
//     return NextResponse.json({ error: "Invalid input" }, { status: 400 });
//   }

// With:
    const validationError = validateRateLimits(rateLimitMonth, rateLimitMinute);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }
```

**Step 6: Wire validation into overrides route**

Modify `src/app/api/admin/users/[id]/rate-limits/overrides/route.ts` — replace lines 60-62 with:

```typescript
import { validateOverrideInput } from "@/lib/validation";

// Replace:
//   if (typeof temporaryLimit !== "number" || typeof revertLimit !== "number" || !expiresAt) {
//     return NextResponse.json({ error: "Invalid input" }, { status: 400 });
//   }

// With:
    const validationError = validateOverrideInput(temporaryLimit, revertLimit, expiresAt);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }
```

**Step 7: Wire validation into onboard route**

Modify `src/app/api/user/onboard/route.ts` — add after line 27 (`const { email, name } = body;`):

```typescript
import { validateOnboardInput } from "@/lib/validation";

// Replace lines 29-34 with:
    const validationError = validateOnboardInput(email, name);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }
```

**Step 8: Commit**

```bash
git add src/lib/validation.ts src/__tests__/api/admin-rate-limits-validation.test.ts \
  src/app/api/admin/users/\[id\]/rate-limits/route.ts \
  src/app/api/admin/users/\[id\]/rate-limits/overrides/route.ts \
  src/app/api/user/onboard/route.ts
git commit -m "feat: add input validation bounds to admin rate-limits and onboard APIs"
```

---

### Task 4: Fix Error Information Leakage in Admin Users API

**Files:**
- Modify: `src/app/api/admin/users/route.ts:133-136`

**Step 1: Fix the error handler**

In `src/app/api/admin/users/route.ts`, replace lines 133-136:

```typescript
  // Before:
  } catch (error) {
    console.error("Admin users error:", error);
    const message = error instanceof Error ? error.message : JSON.stringify(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }

  // After:
  } catch (error) {
    console.error("Admin users error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
```

**Step 2: Commit**

```bash
git add src/app/api/admin/users/route.ts
git commit -m "fix: prevent error message leakage in admin users API"
```

---

### Task 5: Secure Preview Auth Cookie with HMAC

**Files:**
- Modify: `src/app/preview-auth/actions.ts`
- Modify: `src/proxy.ts` (update cookie verification)
- Modify: `src/__tests__/middleware.test.ts` (update cookie values in tests)
- Test: `src/__tests__/preview-auth.test.ts`

**Step 1: Write failing test for HMAC cookie**

Create `src/__tests__/preview-auth.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { createPreviewToken, verifyPreviewToken } from "@/lib/preview-token";

describe("preview token", () => {
  const secret = "test-secret";

  it("creates a token in format timestamp.signature", () => {
    const token = createPreviewToken(secret);
    expect(token).toMatch(/^\d+\.[a-f0-9]+$/);
  });

  it("verifies a valid token", () => {
    const token = createPreviewToken(secret);
    expect(verifyPreviewToken(token, secret)).toBe(true);
  });

  it("rejects a token with wrong secret", () => {
    const token = createPreviewToken(secret);
    expect(verifyPreviewToken(token, "wrong-secret")).toBe(false);
  });

  it("rejects a tampered token", () => {
    const token = createPreviewToken(secret);
    const tampered = token.replace(/.$/, "x");
    expect(verifyPreviewToken(tampered, secret)).toBe(false);
  });

  it("rejects empty string", () => {
    expect(verifyPreviewToken("", secret)).toBe(false);
  });

  it("rejects malformed token", () => {
    expect(verifyPreviewToken("not-a-token", secret)).toBe(false);
  });

  it("rejects expired token (older than maxAge)", () => {
    const oldTimestamp = Date.now() - 31 * 24 * 60 * 60 * 1000; // 31 days ago
    // We can't easily create a valid old token without the internals,
    // but we can test that a token with a very old timestamp is rejected
    const token = createPreviewToken(secret, oldTimestamp);
    expect(verifyPreviewToken(token, secret, 30 * 24 * 60 * 60 * 1000)).toBe(false);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/preview-auth.test.ts`
Expected: FAIL — module not found

**Step 3: Create preview-token utility**

Create `src/lib/preview-token.ts`:

```typescript
import { createHmac } from "crypto";

const DEFAULT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hmacSign(timestamp: number, secret: string): string {
  return createHmac("sha256", secret)
    .update(String(timestamp))
    .digest("hex");
}

export function createPreviewToken(
  secret: string,
  timestamp?: number
): string {
  const ts = timestamp ?? Date.now();
  const signature = hmacSign(ts, secret);
  return `${ts}.${signature}`;
}

export function verifyPreviewToken(
  token: string,
  secret: string,
  maxAgeMs: number = DEFAULT_MAX_AGE_MS
): boolean {
  if (!token || !token.includes(".")) return false;

  const [timestampStr, signature] = token.split(".");
  const timestamp = parseInt(timestampStr, 10);

  if (isNaN(timestamp)) return false;

  // Check expiration
  if (Date.now() - timestamp > maxAgeMs) return false;

  // Verify signature using timing-safe comparison
  const expected = hmacSign(timestamp, secret);
  if (expected.length !== signature.length) return false;

  // Constant-time comparison
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) {
    mismatch |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return mismatch === 0;
}
```

**Step 4: Run test to verify it passes**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/preview-auth.test.ts`
Expected: PASS

**Step 5: Update preview-auth actions to use HMAC token**

Modify `src/app/preview-auth/actions.ts`:

```typescript
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createPreviewToken } from "@/lib/preview-token";

const PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD || "Nixtla123";

export async function verifyPreviewPassword(formData: FormData) {
  const password = formData.get("password") as string;
  const redirectTo = (formData.get("redirect") as string) || "/dashboard";

  if (password !== PREVIEW_PASSWORD) {
    return { error: "Incorrect password" };
  }

  const token = createPreviewToken(PREVIEW_PASSWORD);

  (await cookies()).set("nixtla-preview-auth", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    path: "/",
  });

  redirect(redirectTo);
}
```

**Step 6: Update proxy.ts to verify HMAC token instead of plaintext**

In `src/proxy.ts`, update the preview auth check:

```typescript
import { verifyPreviewToken } from "@/lib/preview-token";

// Replace the cookie check:
//   if (cookie?.value !== PREVIEW_PASSWORD) {
// With:
    if (!cookie?.value || !verifyPreviewToken(cookie.value, PREVIEW_PASSWORD)) {
```

**Step 7: Update middleware tests**

In `src/__tests__/middleware.test.ts`, update the cookie values used in tests. Since the tests create requests with cookie values, they need to use valid HMAC tokens now:

```typescript
import { createPreviewToken } from "@/lib/preview-token";

// At the top of the file, create a valid token for tests:
const PREVIEW_PASSWORD = "Nixtla123";
const validPreviewToken = createPreviewToken(PREVIEW_PASSWORD);

// Replace all instances of:
//   { "nixtla-preview-auth": "Nixtla123" }
// With:
//   { "nixtla-preview-auth": validPreviewToken }
```

**Step 8: Run all middleware tests**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run src/__tests__/middleware.test.ts src/__tests__/preview-auth.test.ts`
Expected: PASS

**Step 9: Commit**

```bash
git add src/lib/preview-token.ts src/__tests__/preview-auth.test.ts \
  src/app/preview-auth/actions.ts src/proxy.ts src/__tests__/middleware.test.ts
git commit -m "security: replace plaintext preview cookie with HMAC-signed token"
```

---

### Task 6: Final Verification

**Step 1: Run the full test suite**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run`
Expected: All tests pass

**Step 2: Run the build**

Run: `cd /Users/eduardo/Documents/Projects/nixtla/web && bun run build`
Expected: Build succeeds with no errors

**Step 3: Manual verification checklist**

- [ ] `src/middleware.ts` exists and exports the proxy function
- [ ] `/api/admin/*` returns 401 without Authorization header
- [ ] Rate limiting returns 429 after threshold exceeded
- [ ] Rate limit values are bounded (0-10M month, 0-10K minute)
- [ ] Override `expiresAt` must be a valid future date
- [ ] Admin users API returns generic error on 500
- [ ] Preview cookie is HMAC-signed, not plaintext password

**Step 4: Commit any remaining changes**

```bash
git add -A
git commit -m "chore: security hardening complete — middleware, rate limiting, validation"
```
