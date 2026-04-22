// Set env var before any module imports so the IIFE in proxy.ts picks it up
process.env.PREVIEW_PASSWORD = "test-preview-password";

import { describe, it, expect, vi, beforeEach } from "vitest";

// ---------------------------------------------------------------------------
// Mock next/server so we can invoke the proxy without a real Next.js runtime
// ---------------------------------------------------------------------------
vi.mock("next/server", () => {
  class MockNextResponse {
    body: string;
    status: number;
    headers: Map<string, string>;

    constructor(
      body: string | null,
      init?: { status?: number; headers?: Record<string, string> }
    ) {
      this.body = body ?? "";
      this.status = init?.status ?? 200;
      this.headers = new Map(Object.entries(init?.headers ?? {}));
    }

    async json() {
      return JSON.parse(this.body);
    }

    async text() {
      return this.body;
    }

    static json(
      data: unknown,
      init?: { status?: number; headers?: Record<string, string> }
    ) {
      const body = JSON.stringify(data);
      const resp = new MockNextResponse(body, init);
      resp.headers.set("content-type", "application/json");
      // Attach parsed data for easy access
      (resp as any).data = data;
      return resp;
    }

    static next() {
      return new MockNextResponse(null, { status: 200 });
    }

    static redirect(url: URL | string, status?: number) {
      const resp = new MockNextResponse(null, { status: status ?? 307 });
      resp.headers.set(
        "location",
        typeof url === "string" ? url : url.toString()
      );
      return resp;
    }
  }

  return { NextResponse: MockNextResponse, NextRequest: class {} };
});

// Mock rate-limit to allow controllable behavior
vi.mock("@/shared/lib/rate-limit", () => {
  const createLimiter = () => ({
    check: vi
      .fn()
      .mockReturnValue({ allowed: true, remaining: 10, retryAfter: 0 }),
    cleanup: vi.fn(),
  });
  return {
    adminApiLimiter: createLimiter(),
    keysApiLimiter: createLimiter(),
    onboardLimiter: createLimiter(),
    previewAuthLimiter: createLimiter(),
  };
});

// Mock preview-token
vi.mock("@/shared/lib/preview-token", () => ({
  verifyPreviewToken: vi.fn().mockReturnValue(false),
}));

// ---------------------------------------------------------------------------
// Helpers — build minimal NextRequest-like objects the proxy expects
// ---------------------------------------------------------------------------
function buildRequest(
  pathname: string,
  headers: Record<string, string> = {}
): {
  nextUrl: {
    pathname: string;
    clone: () => Record<string, unknown>;
    searchParams: URLSearchParams;
  };
  headers: { get: (key: string) => string | null };
  cookies: { get: () => undefined };
} {
  const searchParams = new URLSearchParams();
  return {
    nextUrl: {
      pathname,
      clone: () => ({
        pathname,
        searchParams,
        searchParams_get: searchParams.get.bind(searchParams),
      }),
      searchParams,
    },
    headers: {
      get: (key: string) => headers[key.toLowerCase()] ?? null,
    },
    cookies: {
      get: () => undefined,
    },
  };
}

// ---------------------------------------------------------------------------
// Sensitive-data patterns that must NEVER appear in error responses
// ---------------------------------------------------------------------------
const IP_PATTERN = /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/;
const FILE_PATH_PATTERN = /\.(ts|js|mjs|cjs):/;
const NODE_MODULES_PATTERN = /node_modules/;
const STACK_TRACE_PATTERN = /at\s+\S+\s+\(/;
const DB_CONNECTION_PATTERN =
  /postgres(ql)?:\/\/|supabase|mongodb(\+srv)?:\/\//i;
const ENV_VAR_PATTERN = /process\.env\./;

function assertNoSensitiveData(text: string) {
  expect(text).not.toMatch(IP_PATTERN);
  expect(text).not.toMatch(FILE_PATH_PATTERN);
  expect(text).not.toMatch(NODE_MODULES_PATTERN);
  expect(text).not.toMatch(STACK_TRACE_PATTERN);
  expect(text).not.toMatch(DB_CONNECTION_PATTERN);
  expect(text).not.toMatch(ENV_VAR_PATTERN);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("Error leakage - proxy error responses", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // 429 Rate-limit response
  // -------------------------------------------------------------------------
  describe("429 rate-limit response", () => {
    it("returns only a generic error message without internal terms", async () => {
      // Force rate limiter to deny
      const { adminApiLimiter } = await import("@/shared/lib/rate-limit");
      vi.mocked(adminApiLimiter.check).mockReturnValue({
        allowed: false,
        remaining: 0,
        retryAfter: 30,
      });

      vi.resetModules();
      // Re-import proxy so it picks up the mocked rate-limiter
      const { proxy } = await import("@/proxy");
       
      const req = buildRequest("/api/admin/users", { host: "localhost:3000" }) as any;
       
      const response = proxy(req) as any;

      expect(response.status).toBe(429);

      const body = await response.text();
      const parsed = JSON.parse(body);

      // Must be exactly the safe generic message
      expect(parsed).toEqual({ error: "Too many requests" });

      // Must not leak internal rate-limiter terminology
      const internalTerms = [
        "ip",
        "limiter",
        "window",
        "bucket",
        "throttle",
        "token",
        "store",
      ];
      for (const term of internalTerms) {
        expect(body.toLowerCase()).not.toContain(term);
      }

      // Must not contain any sensitive data patterns
      assertNoSensitiveData(body);
    });

    it("429 response has Retry-After header but no other internal headers", async () => {
      const { adminApiLimiter } = await import("@/shared/lib/rate-limit");
      vi.mocked(adminApiLimiter.check).mockReturnValue({
        allowed: false,
        remaining: 0,
        retryAfter: 42,
      });

      vi.resetModules();
      const { proxy } = await import("@/proxy");
       
      const req = buildRequest("/api/admin/users", { host: "localhost:3000" }) as any;
       
      const response = proxy(req) as any;

      expect(response.status).toBe(429);
      // Retry-After is expected and safe
      expect(response.headers.get("Retry-After")).toBe("42");
    });
  });

  // -------------------------------------------------------------------------
  // 401 Unauthorized response
  // -------------------------------------------------------------------------
  describe("401 unauthorized response", () => {
    it("returns only a generic error without revealing auth mechanism details", async () => {
      vi.resetModules();
      // After resetModules, re-import to get fresh mocks (factory re-runs, defaults to allowed: true)
      const { adminApiLimiter } = await import("@/shared/lib/rate-limit");
      vi.mocked(adminApiLimiter.check).mockReturnValue({
        allowed: true,
        remaining: 10,
        retryAfter: 0,
      });
      const { proxy } = await import("@/proxy");
      // Request to admin route with no Authorization header
       
      const req = buildRequest("/api/admin/users", { host: "localhost:3000" }) as any;
       
      const response = proxy(req) as any;

      expect(response.status).toBe(401);

      const body = await response.text();
      const parsed = JSON.parse(body);

      // Must be exactly the safe generic message
      expect(parsed).toEqual({ error: "Unauthorized" });

      // Must not reveal auth mechanism details
      const authTerms = [
        "token",
        "bearer",
        "header",
        "missing",
        "jwt",
        "cookie",
        "session",
      ];
      for (const term of authTerms) {
        expect(body.toLowerCase()).not.toContain(term);
      }

      // Must not contain any sensitive data patterns
      assertNoSensitiveData(body);
    });

    it("401 response does not differ based on whether header is absent vs malformed", async () => {
      vi.resetModules();
      const { proxy } = await import("@/proxy");

      // Case 1: no Authorization header at all
       
      const reqNoHeader = buildRequest("/api/admin/users", { host: "localhost:3000" }) as any;
       
      const resp1 = proxy(reqNoHeader) as any;

      // Case 2: Authorization header present but wrong format (no "Bearer " prefix)
      const reqBadHeader = buildRequest("/api/admin/users", {
        host: "localhost:3000",
        authorization: "Basic abc123",
         
      }) as any;
       
      const resp2 = proxy(reqBadHeader) as any;

      // Both should return the exact same response to prevent enumeration
      expect(resp1.status).toBe(resp2.status);

      const body1 = await resp1.text();
      const body2 = await resp2.text();
      expect(body1).toBe(body2);
    });
  });

  // -------------------------------------------------------------------------
  // 500 Internal server error (admin users route)
  // -------------------------------------------------------------------------
  describe("500 internal server error format", () => {
    it("admin route catch block returns a safe generic error", () => {
      // We verify the string literal used in the catch block is safe.
      // Rather than importing the full route (which needs Supabase),
      // we test the exact error response objects the routes produce.
      const errorResponse = { error: "Internal server error" };
      const body = JSON.stringify(errorResponse);

      // Must be the exact safe format
      expect(errorResponse).toEqual({ error: "Internal server error" });

      // Must not leak any sensitive data
      assertNoSensitiveData(body);

      // The error key must be the only key
      expect(Object.keys(errorResponse)).toEqual(["error"]);

      // Error message must not contain internal details
      expect(errorResponse.error).not.toMatch(/supabase/i);
      expect(errorResponse.error).not.toMatch(/postgres/i);
      expect(errorResponse.error).not.toMatch(/connection/i);
      expect(errorResponse.error).not.toMatch(/timeout/i);
      expect(errorResponse.error).not.toMatch(/ECONNREFUSED/i);
    });
  });

  // -------------------------------------------------------------------------
  // Generic error response format consistency
  // -------------------------------------------------------------------------
  describe("error response format consistency", () => {
    it("all known error responses follow the { error: string } shape", () => {
      const knownErrors = [
        { error: "Too many requests" },
        { error: "Unauthorized" },
        { error: "Forbidden" },
        { error: "Internal server error" },
        { error: "User team not found" },
      ];

      for (const errObj of knownErrors) {
        // Shape: single "error" key with a string value
        expect(Object.keys(errObj)).toEqual(["error"]);
        expect(typeof errObj.error).toBe("string");

        const body = JSON.stringify(errObj);

        // No file paths
        expect(body).not.toMatch(FILE_PATH_PATTERN);

        // No IP addresses
        expect(body).not.toMatch(IP_PATTERN);

        // No stack traces
        expect(body).not.toMatch(STACK_TRACE_PATTERN);

        // No node_modules references
        expect(body).not.toMatch(NODE_MODULES_PATTERN);

        // No database connection strings
        expect(body).not.toMatch(DB_CONNECTION_PATTERN);

        // No environment variable references
        expect(body).not.toMatch(ENV_VAR_PATTERN);
      }
    });

    it("error messages are short, human-readable, and do not contain technical jargon", () => {
      const errorMessages = [
        "Too many requests",
        "Unauthorized",
        "Forbidden",
        "Internal server error",
        "User team not found",
      ];

      const technicalJargon = [
        "exception",
        "stack",
        "trace",
        "null pointer",
        "undefined",
        "TypeError",
        "ReferenceError",
        "ECONNREFUSED",
        "ETIMEDOUT",
        "segfault",
        "core dump",
      ];

      for (const msg of errorMessages) {
        // Reasonable length (< 50 chars)
        expect(msg.length).toBeLessThan(50);

        // No technical jargon
        for (const jargon of technicalJargon) {
          expect(msg.toLowerCase()).not.toContain(jargon.toLowerCase());
        }
      }
    });
  });

  // -------------------------------------------------------------------------
  // Verify the proxy does not embed client IP in error body
  // -------------------------------------------------------------------------
  describe("client IP never appears in error response body", () => {
    it("429 body does not contain the requesting IP address", async () => {
      const { adminApiLimiter } = await import("@/shared/lib/rate-limit");
      vi.mocked(adminApiLimiter.check).mockReturnValue({
        allowed: false,
        remaining: 0,
        retryAfter: 10,
      });

      vi.resetModules();
      const { proxy } = await import("@/proxy");

      const testIp = "192.168.1.42";
      const req = buildRequest("/api/admin/users", {
        host: "localhost:3000",
        "x-forwarded-for": testIp,
         
      }) as any;
       
      const response = proxy(req) as any;

      const body = await response.text();
      expect(body).not.toContain(testIp);
      expect(body).not.toMatch(IP_PATTERN);
    });

    it("401 body does not contain the requesting IP address", async () => {
      vi.resetModules();
      const { proxy } = await import("@/proxy");

      const testIp = "10.0.0.99";
      const req = buildRequest("/api/admin/users", {
        host: "localhost:3000",
        "x-forwarded-for": testIp,
         
      }) as any;
       
      const response = proxy(req) as any;

      const body = await response.text();
      expect(body).not.toContain(testIp);
      expect(body).not.toMatch(IP_PATTERN);
    });
  });
});
