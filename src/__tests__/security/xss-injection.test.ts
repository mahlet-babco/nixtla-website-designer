import { describe, it, expect, vi, beforeEach } from "vitest";
import { slugify } from "@/shared/utils/slugify";

// ---------------------------------------------------------------------------
// 1. API endpoint safety
// ---------------------------------------------------------------------------
vi.mock("next/server", () => ({
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => {
      const body = JSON.stringify(data);
      return {
        data,
        status: init?.status ?? 200,
        headers: new Map([["content-type", "application/json"]]),
        json: async () => JSON.parse(body),
        text: async () => body,
      };
    },
  },
}));

describe("API endpoint safety - GET /api/status", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns valid JSON that can be parsed without error", async () => {
    const mockData = {
      status: { indicator: "none", description: "All Systems Operational" },
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockData),
        })
      )
    );

    vi.resetModules();
    vi.mock("next/server", () => ({
      NextResponse: {
        json: (data: unknown, init?: { status?: number }) => {
          const body = JSON.stringify(data);
          return {
            data,
            status: init?.status ?? 200,
            headers: new Map([["content-type", "application/json"]]),
            json: async () => JSON.parse(body),
            text: async () => body,
          };
        },
      },
    }));

    const { GET } = await import("@/app/api/status/route.js");
    const response = await GET();

    // Status code must be 200
    expect(response.status).toBe(200);

    // Must produce valid JSON (no SyntaxError)
    const text = await response.text();
    expect(() => JSON.parse(text)).not.toThrow();

    // Content-type must be application/json
    expect(response.headers.get("content-type")).toBe("application/json");
  });

  it("fallback response is also valid JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("network down")))
    );

    vi.resetModules();
    vi.mock("next/server", () => ({
      NextResponse: {
        json: (data: unknown, init?: { status?: number }) => {
          const body = JSON.stringify(data);
          return {
            data,
            status: init?.status ?? 200,
            headers: new Map([["content-type", "application/json"]]),
            json: async () => JSON.parse(body),
            text: async () => body,
          };
        },
      },
    }));

    const { GET } = await import("@/app/api/status/route.js");
    const response = await GET();

    const text = await response.text();
    expect(() => JSON.parse(text)).not.toThrow();

    const data = JSON.parse(text);
    expect(data).toHaveProperty("status");
    expect(data.status).toHaveProperty("indicator");
    expect(data.status).toHaveProperty("description");
  });

  it("response does not contain raw HTML or script tags", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              status: { indicator: "none", description: "OK" },
            }),
        })
      )
    );

    vi.resetModules();
    vi.mock("next/server", () => ({
      NextResponse: {
        json: (data: unknown, init?: { status?: number }) => {
          const body = JSON.stringify(data);
          return {
            data,
            status: init?.status ?? 200,
            headers: new Map([["content-type", "application/json"]]),
            json: async () => JSON.parse(body),
            text: async () => body,
          };
        },
      },
    }));

    const { GET } = await import("@/app/api/status/route.js");
    const response = await GET();
    const text = await response.text();

    expect(text).not.toMatch(/<script/i);
    expect(text).not.toMatch(/<\/script>/i);
    expect(text).not.toMatch(/<!DOCTYPE/i);
  });
});

// ---------------------------------------------------------------------------
// 2. Slugify sanitization against XSS payloads
// ---------------------------------------------------------------------------
describe("slugify - XSS payload sanitization", () => {
  it("strips script tags completely", () => {
    const result = slugify("<script>alert('xss')</script>");
    expect(result).not.toContain("<");
    expect(result).not.toContain(">");
    // The word "script" as plain text is harmless — what matters is no HTML tags remain
    // Should produce only safe alphanumeric/hyphen output
    expect(result).toMatch(/^[a-z0-9_-]*$/);
  });

  it("strips nested/encoded script tags", () => {
    const payloads = [
      '<SCRIPT SRC="https://evil.com/xss.js"></SCRIPT>',
      '<img src=x onerror="alert(1)">',
      "<svg onload=alert(1)>",
      '<body onload="alert(1)">',
      "<<script>alert('xss');//<</script>",
    ];

    for (const payload of payloads) {
      const result = slugify(payload);
      expect(result).not.toContain("<");
      expect(result).not.toContain(">");
      expect(result).toMatch(/^[a-z0-9_-]*$/);
    }
  });

  it("strips event handler attributes", () => {
    const result = slugify('onerror="alert(1)"');
    expect(result).not.toContain("=");
    expect(result).not.toContain('"');
    expect(result).toMatch(/^[a-z0-9_-]*$/);
  });

  it("strips various event handler payloads", () => {
    const payloads = [
      "onmouseover=alert(1)",
      'onfocus="alert(document.cookie)"',
      "onclick=fetch('https://evil.com')",
    ];

    for (const payload of payloads) {
      const result = slugify(payload);
      expect(result).not.toContain("=");
      expect(result).not.toContain("(");
      expect(result).not.toContain(")");
      expect(result).toMatch(/^[a-z0-9_-]*$/);
    }
  });

  it("sanitizes SQL injection strings", () => {
    const result = slugify("'; DROP TABLE users;--");
    expect(result).not.toContain("'");
    expect(result).not.toContain(";");
    expect(result).not.toContain("--");
    expect(result).toMatch(/^[a-z0-9_-]*$/);
  });

  it("sanitizes various SQL injection payloads", () => {
    const payloads = [
      "1 OR 1=1",
      "1; SELECT * FROM users",
      "admin'--",
      "' UNION SELECT null,null,null--",
      "Robert'); DROP TABLE Students;--",
    ];

    for (const payload of payloads) {
      const result = slugify(payload);
      expect(result).not.toContain("'");
      expect(result).not.toContain(";");
      expect(result).not.toContain("=");
      expect(result).not.toContain("*");
      expect(result).toMatch(/^[a-z0-9_-]*$/);
    }
  });

  it("handles HTML entities safely", () => {
    const result = slugify("&lt;script&gt;");
    // The & and ; are stripped by the regex, leaving only safe chars
    expect(result).not.toContain("&");
    expect(result).not.toContain(";");
    expect(result).toMatch(/^[a-z0-9_-]*$/);
  });

  it("handles encoded HTML entity payloads", () => {
    const payloads = [
      "&lt;img src=x onerror=alert(1)&gt;",
      "&#60;script&#62;alert(1)&#60;/script&#62;",
      "&amp;lt;script&amp;gt;",
    ];

    for (const payload of payloads) {
      const result = slugify(payload);
      expect(result).not.toContain("&");
      expect(result).not.toContain(";");
      expect(result).not.toContain("<");
      expect(result).not.toContain(">");
      expect(result).toMatch(/^[a-z0-9_-]*$/);
    }
  });

  it("handles javascript: protocol payloads", () => {
     
    const payloads = [
      "javascript:alert(1)", // eslint-disable-line no-script-url
      "javascript:void(0)", // eslint-disable-line no-script-url
      "data:text/html,<script>alert(1)</script>",
    ];

    for (const payload of payloads) {
      const result = slugify(payload);
      expect(result).not.toContain(":");
      expect(result).not.toContain("(");
      expect(result).not.toContain(")");
      expect(result).toMatch(/^[a-z0-9_-]*$/);
    }
  });

  it("handles null bytes and control characters", () => {
    const payloads = ["test\x00payload", "test\x0dpayload", "test\x0apayload"];

    for (const payload of payloads) {
      const result = slugify(payload);
      expect(result).toMatch(/^[a-z0-9_-]*$/);
    }
  });
});

// ---------------------------------------------------------------------------
// 3. URL path safety - dynamic route parameter sanitization
// ---------------------------------------------------------------------------
describe("URL path safety - dynamic route parameters as slugs", () => {
  it("blog slug with XSS payload produces safe output", () => {
    const maliciousSlugs = [
      "<script>alert('xss')</script>",
      "../../../etc/passwd",
      "%3Cscript%3Ealert(1)%3C/script%3E",
      "valid-slug/<script>alert(1)</script>",
      "slug?param=<script>",
    ];

    for (const slug of maliciousSlugs) {
      const safe = slugify(slug);
      expect(safe).toMatch(/^[a-z0-9_-]*$/);
      expect(safe).not.toContain("<");
      expect(safe).not.toContain(">");
      expect(safe).not.toContain("/");
      expect(safe).not.toContain("?");
      expect(safe).not.toContain("%");
    }
  });

  it("success story slug with injection is safe", () => {
    const maliciousSlugs = [
      "'; DROP TABLE success_stories;--",
      "microsoft<script>alert(1)</script>",
      'lyft" onload="alert(1)',
    ];

    for (const slug of maliciousSlugs) {
      const safe = slugify(slug);
      expect(safe).toMatch(/^[a-z0-9_-]*$/);
      expect(safe).not.toContain("'");
      expect(safe).not.toContain('"');
      expect(safe).not.toContain(";");
      expect(safe).not.toContain("<");
    }
  });

  it("documentation library path with traversal attack is safe", () => {
    const maliciousPaths = [
      "../../secret-file",
      "timegpt/../../etc/passwd",
      "..%2F..%2Fetc%2Fpasswd",
      "timegpt%00.txt",
    ];

    for (const path of maliciousPaths) {
      const safe = slugify(path);
      expect(safe).toMatch(/^[a-z0-9_-]*$/);
      expect(safe).not.toContain("..");
      expect(safe).not.toContain("/");
      expect(safe).not.toContain("%");
      expect(safe).not.toContain("\x00");
    }
  });

  it("slugified output is always a valid URL path segment", () => {
    // RFC 3986 unreserved characters for path segments: A-Z a-z 0-9 - . _ ~
    // slugify is even more restrictive: only a-z 0-9 _ -
    const inputs = [
      "Normal Blog Post Title",
      "Title with Special Ch@r$!",
      "  lots   of   spaces  ",
      "UPPERCASE-title",
      "123-numeric-start",
      "emoji-title-😀-test",
    ];

    for (const input of inputs) {
      const result = slugify(input);
      // Must only contain URL-safe characters
      expect(result).toMatch(/^[a-z0-9_-]*$/);
      // Must not start or end with hyphens
      expect(result).not.toMatch(/^-/);
      expect(result).not.toMatch(/-$/);
      // Must not contain consecutive hyphens
      expect(result).not.toMatch(/--/);
    }
  });
});
