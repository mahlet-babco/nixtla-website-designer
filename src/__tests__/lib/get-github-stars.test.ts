import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getGithubStars } from "@/shared/lib/get-github-stars";

describe("getGithubStars", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function mockFetch(response: { ok: boolean; json?: () => Promise<any> }) {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(response);
  }

  it('parses "16k" message correctly', async () => {
    mockFetch({
      ok: true,
      json: async () => ({ message: "16k" }),
    });
    const stars = await getGithubStars();
    expect(stars).toBe(16);
  });

  it('parses "2.5k" message correctly', async () => {
    mockFetch({
      ok: true,
      json: async () => ({ message: "2.5k" }),
    });
    const stars = await getGithubStars();
    expect(stars).toBe(2.5);
  });

  it("parses numeric message without k suffix", async () => {
    mockFetch({
      ok: true,
      json: async () => ({ message: "350" }),
    });
    const stars = await getGithubStars();
    expect(stars).toBe(350);
  });

  it("returns fallback when response is not ok", async () => {
    mockFetch({ ok: false });
    const stars = await getGithubStars();
    expect(stars).toBe(16);
  });

  it("returns fallback when fetch throws", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Network error")
    );
    const stars = await getGithubStars();
    expect(stars).toBe(16);
  });

  it("returns fallback when message is missing", async () => {
    mockFetch({
      ok: true,
      json: async () => ({}),
    });
    const stars = await getGithubStars();
    expect(stars).toBe(16);
  });

  it("returns fallback when message is not a parseable number", async () => {
    mockFetch({
      ok: true,
      json: async () => ({ message: "not-a-number" }),
    });
    const stars = await getGithubStars();
    expect(stars).toBe(16);
  });

  it("returns fallback when parsed value is NaN", async () => {
    mockFetch({
      ok: true,
      json: async () => ({ message: "" }),
    });
    const stars = await getGithubStars();
    expect(stars).toBe(16);
  });

  it("returns fallback when parsed value is Infinity", async () => {
    mockFetch({
      ok: true,
      json: async () => ({ message: "Infinity" }),
    });
    const stars = await getGithubStars();
    // parseFloat("Infinity") === Infinity, Number.isFinite(Infinity) === false
    expect(stars).toBe(16);
  });

  it("calls fetch with the correct URL and revalidation config", async () => {
    mockFetch({
      ok: true,
      json: async () => ({ message: "16k" }),
    });

    await getGithubStars();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://img.shields.io/github/stars/nixtla.json",
      { next: { revalidate: 86400 } }
    );
  });

  it('handles uppercase K suffix like "16K"', async () => {
    mockFetch({
      ok: true,
      json: async () => ({ message: "16K" }),
    });
    const stars = await getGithubStars();
    expect(stars).toBe(16);
  });
});
