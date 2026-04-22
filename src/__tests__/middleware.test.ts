import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { createPreviewToken } from "@/shared/lib/preview-token";

const TEST_PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD!;
const validPreviewCookie = createPreviewToken(TEST_PREVIEW_PASSWORD);

function createRequest(
  url: string,
  host = "nixtla.io",
  cookies?: Record<string, string>
): NextRequest {
  const req = new NextRequest(new URL(url, "http://localhost:3000"), {
    headers: { host },
  });
  if (cookies) {
    for (const [name, value] of Object.entries(cookies)) {
      req.cookies.set(name, value);
    }
  }
  return req;
}

describe("proxy", () => {
  describe("blog underscore to hyphen redirect", () => {
    it("redirects blog URLs with underscores to hyphens", () => {
      const res = proxy(createRequest("/blog/my_blog_post"));
      expect(res.status).toBe(301);
      expect(res.headers.get("location")).toContain("/blog/my-blog-post");
    });

    it("does not redirect blog URLs without underscores", () => {
      const res = proxy(createRequest("/blog/my-blog-post"));
      expect(res.status).not.toBe(301);
    });

    it("replaces multiple underscores", () => {
      const res = proxy(createRequest("/blog/a_b_c_d"));
      expect(res.status).toBe(301);
      expect(res.headers.get("location")).toContain("/blog/a-b-c-d");
    });
  });

  describe("x-pathname header", () => {
    it("sets x-pathname header for normal routes", () => {
      const res = proxy(createRequest("/about"));
      expect(res.headers.get("x-pathname")).toBe("/about");
    });

    it("sets x-pathname header for homepage", () => {
      const res = proxy(createRequest("/"));
      expect(res.headers.get("x-pathname")).toBe("/");
    });
  });

  describe("dashboard routes pass through (auth handled client-side by AuthGate)", () => {
    it("allows /dashboard/api-keys without auth cookie", () => {
      const res = proxy(createRequest("/dashboard/api-keys"));
      expect(res.status).not.toBe(307);
    });

    it("allows /dashboard/usage without auth cookie", () => {
      const res = proxy(createRequest("/dashboard/usage"));
      expect(res.status).not.toBe(307);
    });

    it("allows /dashboard (exact) without auth cookie", () => {
      const res = proxy(createRequest("/dashboard"));
      expect(res.status).not.toBe(307);
    });
  });

  describe("admin routes pass through (auth handled client-side by AdminGate)", () => {
    it("allows /admin without auth cookie", () => {
      const res = proxy(createRequest("/admin"));
      expect(res.status).not.toBe(307);
    });

    it("allows /admin/analytics without auth cookie", () => {
      const res = proxy(createRequest("/admin/analytics"));
      expect(res.status).not.toBe(307);
    });

    it("does not affect /api/admin (handled by Bearer check)", () => {
      // /api/admin is gated by the Bearer token check, not the cookie check
      const res = proxy(createRequest("/api/admin/users"));
      expect(res.status).toBe(401);
    });
  });

  describe("preview auth", () => {
    it("does not gate /dashboard (preview removed)", () => {
      const res = proxy(createRequest("/dashboard"));
      expect(res.status).not.toBe(307);
    });

    it("redirects /documentation to /preview-auth when no cookie", () => {
      const res = proxy(createRequest("/documentation"));
      expect(res.status).toBe(307);
      const location = res.headers.get("location");
      expect(location).toContain("/preview-auth");
      expect(location).toContain("redirect=%2Fdocumentation");
    });

    it("allows /documentation with correct preview cookie", () => {
      const res = proxy(
        createRequest("/documentation", "nixtla.io", {
          "nixtla-preview-auth": validPreviewCookie,
        })
      );
      expect(res.status).not.toBe(307);
      expect(res.headers.get("location")).toBeNull();
    });

    it("does not redirect / (homepage) to preview-auth", () => {
      const res = proxy(createRequest("/"));
      expect(res.status).not.toBe(307);
      expect(res.headers.get("location")).toBeNull();
    });

    it("does not redirect /about to preview-auth", () => {
      const res = proxy(createRequest("/about"));
      expect(res.status).not.toBe(307);
      expect(res.headers.get("location")).toBeNull();
    });

    it("does not redirect /preview-auth itself", () => {
      const res = proxy(createRequest("/preview-auth"));
      expect(res.status).not.toBe(307);
    });

    it("sets x-pathname for /dashboard", () => {
      const res = proxy(createRequest("/dashboard"));
      expect(res.headers.get("x-pathname")).toBe("/dashboard");
    });
  });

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

    it("allows /api/admin/users with Authorization header", () => {
      const req = createRequest("/api/admin/users");
      req.headers.set("Authorization", "Bearer fake-token");
      const res = proxy(req);
      expect(res.status).not.toBe(401);
    });

    it("blocks /api/admin with non-Bearer auth", () => {
      const req = createRequest("/api/admin/users");
      req.headers.set("Authorization", "Basic dXNlcjpwYXNz");
      const res = proxy(req);
      expect(res.status).toBe(401);
    });
  });

  describe("rate limiting", () => {
    it("returns 429 when rate limit exceeded for admin API", () => {
      // Create many requests from same IP to exceed limit
      const ip = "rate-limit-test-ip-admin";
      for (let i = 0; i < 60; i++) {
        const req = createRequest("/api/admin/users");
        req.headers.set("Authorization", "Bearer fake-token");
        req.headers.set("x-forwarded-for", ip);
        proxy(req);
      }
      const req = createRequest("/api/admin/users");
      req.headers.set("Authorization", "Bearer fake-token");
      req.headers.set("x-forwarded-for", ip);
      const res = proxy(req);
      expect(res.status).toBe(429);
    });

    it("includes Retry-After header on 429", () => {
      const ip = "rate-limit-retry-after-test";
      for (let i = 0; i < 60; i++) {
        const req = createRequest("/api/admin/users");
        req.headers.set("Authorization", "Bearer fake-token");
        req.headers.set("x-forwarded-for", ip);
        proxy(req);
      }
      const req = createRequest("/api/admin/users");
      req.headers.set("Authorization", "Bearer fake-token");
      req.headers.set("x-forwarded-for", ip);
      const res = proxy(req);
      expect(res.headers.get("Retry-After")).toBeTruthy();
    });

    it("does not rate limit normal page routes", () => {
      const req = createRequest("/about");
      req.headers.set("x-forwarded-for", "normal-page-ip");
      const res = proxy(req);
      expect(res.status).not.toBe(429);
    });
  });
});
