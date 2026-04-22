import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { createPreviewToken } from "@/shared/lib/preview-token";

const PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD!;
const PREVIEW_COOKIE = "nixtla-preview-auth";

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

interface CreateRequestOptions {
  host?: string;
  cookies?: Record<string, string>;
  headers?: Record<string, string>;
}

function createRequest(
  url: string,
  options: CreateRequestOptions = {}
): NextRequest {
  const { host = "nixtla.io", cookies, headers } = options;
  const req = new NextRequest(new URL(url, "http://localhost:3000"), {
    headers: { host, ...headers },
  });
  if (cookies) {
    for (const [name, value] of Object.entries(cookies)) {
      req.cookies.set(name, value);
    }
  }
  return req;
}

// ---------------------------------------------------------------------------
// 1. Preview auth bypass attempts (on /documentation — still gated)
// ---------------------------------------------------------------------------
describe("Auth bypass — preview cookie", () => {
  it("rejects raw plaintext password as cookie value", () => {
    const res = proxy(
      createRequest("/documentation", {
        cookies: { [PREVIEW_COOKIE]: PREVIEW_PASSWORD },
      })
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });

  it("rejects a tampered HMAC signature", () => {
    const token = createPreviewToken(PREVIEW_PASSWORD);
    const dotIndex = token.indexOf(".");
    const ts = token.substring(0, dotIndex);
    const sig = token.substring(dotIndex + 1);
    // Flip last char of the signature
    const flipped = sig.slice(0, -1) + (sig.at(-1) === "a" ? "b" : "a");
    const tampered = `${ts}.${flipped}`;

    const res = proxy(
      createRequest("/documentation", {
        cookies: { [PREVIEW_COOKIE]: tampered },
      })
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });

  it("rejects a token with a modified timestamp", () => {
    const token = createPreviewToken(PREVIEW_PASSWORD);
    const dotIndex = token.indexOf(".");
    const sig = token.substring(dotIndex + 1);
    // Use a different timestamp but keep the original signature
    const modifiedTs = Date.now() - 1000;
    const tampered = `${modifiedTs}.${sig}`;

    const res = proxy(
      createRequest("/documentation", {
        cookies: { [PREVIEW_COOKIE]: tampered },
      })
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });

  it("rejects an empty cookie value", () => {
    const res = proxy(
      createRequest("/documentation", {
        cookies: { [PREVIEW_COOKIE]: "" },
      })
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });

  it("rejects a cookie containing only dots", () => {
    const res = proxy(
      createRequest("/documentation", {
        cookies: { [PREVIEW_COOKIE]: "..." },
      })
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });

  it("rejects a SQL injection payload in cookie", () => {
    const res = proxy(
      createRequest("/documentation", {
        cookies: { [PREVIEW_COOKIE]: "' OR 1=1 --" },
      })
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });

  it("rejects an XSS payload in cookie", () => {
    const res = proxy(
      createRequest("/documentation", {
        cookies: {
          [PREVIEW_COOKIE]: "<script>alert(document.cookie)</script>",
        },
      })
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });

  it("does not gate /dashboard (preview removed)", () => {
    const res = proxy(createRequest("/dashboard"));
    expect(res.status).not.toBe(307);
  });

  it("allows /admin (auth handled client-side by AdminGate)", () => {
    const res = proxy(createRequest("/admin"));
    expect(res.status).not.toBe(307);
  });
});

// ---------------------------------------------------------------------------
// 2. Admin API bypass attempts
// ---------------------------------------------------------------------------
describe("Auth bypass — admin API Authorization header", () => {
  it("rejects an empty Authorization header", () => {
    const res = proxy(
      createRequest("/api/admin/users", {
        headers: { Authorization: "" },
      })
    );
    expect(res.status).toBe(401);
  });

  it("rejects Bearer keyword with no token value", () => {
    // NextRequest trims header values, so "Bearer " becomes "Bearer",
    // which does NOT match the "Bearer " prefix check — blocked as 401.
    const res = proxy(
      createRequest("/api/admin/users", {
        headers: { Authorization: "Bearer " },
      })
    );
    expect(res.status).toBe(401);
  });

  it("rejects Basic auth scheme", () => {
    const res = proxy(
      createRequest("/api/admin/users", {
        headers: { Authorization: "Basic dXNlcjpwYXNz" },
      })
    );
    expect(res.status).toBe(401);
  });

  it("rejects Digest auth scheme", () => {
    const res = proxy(
      createRequest("/api/admin/users", {
        headers: {
          Authorization: 'Digest username="admin", realm="admin", nonce="abc"',
        },
      })
    );
    expect(res.status).toBe(401);
  });

  it("rejects case-altered 'bearer' (all lowercase)", () => {
    const res = proxy(
      createRequest("/api/admin/users", {
        headers: { Authorization: "bearer fake-token" },
      })
    );
    expect(res.status).toBe(401);
  });

  it("blocks all /api/admin subpaths without auth", () => {
    const subpaths = [
      "/api/admin",
      "/api/admin/users",
      "/api/admin/analytics",
      "/api/admin/settings",
      "/api/admin/logs/export",
    ];

    for (const path of subpaths) {
      const res = proxy(createRequest(path));
      expect(res.status).toBe(401);
    }
  });
});

// ---------------------------------------------------------------------------
// 3. Path traversal on preview routes
// ---------------------------------------------------------------------------
describe("Auth bypass — path traversal on preview routes", () => {
  it("redirects /documentation/../documentation without cookie", () => {
    // NextRequest normalises the URL, so /documentation/../documentation
    // becomes /documentation, which is still a protected preview route.
    const res = proxy(createRequest("/documentation/../documentation"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });

  it("redirects URL-encoded path traversal on /documentation without cookie", () => {
    const res = proxy(createRequest("/documentation/..%2Fdocumentation"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/preview-auth");
  });
});
