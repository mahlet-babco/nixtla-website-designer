import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "@/app/(website)/free-trial/route";
import { NextRequest } from "next/server";

describe("GET /free-trial", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it("redirects to default URL when no env var set", () => {
    const request = new NextRequest("https://www.nixtla.io/free-trial");
    const response = GET(request);
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe("/book-a-free-trial");
  });

  it("preserves query parameters", () => {
    const request = new NextRequest(
      "https://www.nixtla.io/free-trial?utm_source=docs&utm_medium=banner"
    );
    const response = GET(request);
    expect(response.status).toBe(307);
    const location = response.headers.get("Location")!;
    expect(location).toContain("utm_source=docs");
    expect(location).toContain("utm_medium=banner");
  });

  it("uses FREE_TRIAL_REDIRECT_URL env var when set", () => {
    vi.stubEnv("FREE_TRIAL_REDIRECT_URL", "/custom-trial-page");
    const request = new NextRequest("https://www.nixtla.io/free-trial");
    const response = GET(request);
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe("/custom-trial-page");
  });

  it("merges query params with custom redirect URL", () => {
    vi.stubEnv("FREE_TRIAL_REDIRECT_URL", "/custom-trial-page");
    const request = new NextRequest(
      "https://www.nixtla.io/free-trial?utm_source=email"
    );
    const response = GET(request);
    const location = response.headers.get("Location")!;
    expect(location).toContain("/custom-trial-page");
    expect(location).toContain("utm_source=email");
  });

  it("sets cache-control to no-store", () => {
    const request = new NextRequest("https://www.nixtla.io/free-trial");
    const response = GET(request);
    expect(response.headers.get("Cache-Control")).toBe(
      "no-store, no-cache, must-revalidate"
    );
  });
});
