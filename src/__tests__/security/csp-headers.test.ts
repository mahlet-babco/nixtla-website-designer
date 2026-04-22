import fs from "fs";
import path from "path";

describe("Content Security Policy", () => {
  let csp: string;

  beforeAll(() => {
    const config = fs.readFileSync(
      path.join(process.cwd(), "next.config.mjs"),
      "utf-8"
    );
    // Match the main (non-docs) CSP — skip the first /docs CSP block
    const matches = [
      ...config.matchAll(
        /key: "Content-Security-Policy",\s+value:\s+["`]([^"`]+)["`]/gs
      ),
    ];
    // The last match is the main site CSP (non-docs)
    expect(matches.length).toBeGreaterThanOrEqual(1);
    csp = matches[matches.length - 1][1];
  });

  describe("connect-src", () => {
    let directiveValue: string;
    beforeAll(() => {
      directiveValue = csp.match(/connect-src ([^;]+)/)?.[1] ?? "";
      expect(directiveValue).not.toBe("");
    });

    const required = [
      "https://analytics.google.com",
      "https://www.google-analytics.com",
      "https://plausible.io",
      "https://api.hubapi.com",
      "https://*.supabase.co",
      "https://o4510868708392960.ingest.us.sentry.io",
    ];

    test.each(required)("connect-src includes %s", (domain) => {
      expect(directiveValue).toContain(domain);
    });
  });

  describe("script-src", () => {
    let directiveValue: string;
    beforeAll(() => {
      directiveValue = csp.match(/script-src ([^;]+)/)?.[1] ?? "";
      expect(directiveValue).not.toBe("");
    });

    const required = [
      "https://plausible.io",
      "https://*.googletagmanager.com",
      "https://*.hsforms.net",
    ];

    test.each(required)("script-src includes %s", (domain) => {
      expect(directiveValue).toContain(domain);
    });
  });

  describe("frame-src", () => {
    let directiveValue: string;
    beforeAll(() => {
      directiveValue = csp.match(/frame-src ([^;]+)/)?.[1] ?? "";
      expect(directiveValue).not.toBe("");
    });

    const required = ["https://forms.hsforms.com", "https://js.hsforms.net"];

    test.each(required)("frame-src includes %s", (domain) => {
      expect(directiveValue).toContain(domain);
    });
  });

  it("has worker-src with blob:", () => {
    expect(csp).toMatch(/worker-src[^;]*blob:/);
  });

  it("object-src is 'none'", () => {
    expect(csp).toContain("object-src 'none'");
  });

  it("base-uri is 'self'", () => {
    expect(csp).toContain("base-uri 'self'");
  });

  it("upgrade-insecure-requests is present", () => {
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("form-action is restricted", () => {
    const m = csp.match(/form-action ([^;]+)/);
    expect(m?.[1]).toContain("'self'");
    expect(m?.[1]).toContain("https://api.hubapi.com");
  });
});
