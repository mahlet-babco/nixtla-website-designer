import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getTotalDownloads } from "@/shared/lib/get-total-downloads";

describe("getTotalDownloads", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  const PACKAGES = [
    "statsforecast",
    "nixtla",
    "mlforecast",
    "neuralforecast",
    "hierarchicalforecast",
    "tsfeatures",
  ];

  /** Build a minimal SVG badge string that the regex in getTotalDownloads can parse */
  function badgeSvg(value: string): string {
    return `<svg><text>downloads</text><text>${value}</text></svg>`;
  }

  function mockAllPackages(badgeValue: string) {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async () => ({
        ok: true,
        text: async () => badgeSvg(badgeValue),
      })
    );
  }

  it("sums downloads across all packages and returns millions", async () => {
    // 10M per package * 6 packages = 60M total => 60
    mockAllPackages("10M");
    const result = await getTotalDownloads();
    expect(result).toBe(60);
  });

  it("fetches all 6 Nixtla packages via badge endpoint", async () => {
    mockAllPackages("1M");
    await getTotalDownloads();

    expect(globalThis.fetch).toHaveBeenCalledTimes(6);
    for (const pkg of PACKAGES) {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        `https://pepy.tech/badge/${pkg}`,
        { next: { revalidate: 86400 } }
      );
    }
  });

  it("floors the millions value (no rounding up)", async () => {
    // 1.9M per package * 6 = 11.4M => floor = 11
    mockAllPackages("1.9M");
    const result = await getTotalDownloads();
    expect(result).toBe(11);
  });

  it("returns fallback when total is less than 1 million", async () => {
    // 100k per package * 6 = 600K => floor(0.6) = 0 => fallback
    mockAllPackages("100k");
    const result = await getTotalDownloads();
    expect(result).toBe(52);
  });

  it("returns fallback when all fetches fail", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async () => ({ ok: false })
    );
    const result = await getTotalDownloads();
    expect(result).toBe(52);
  });

  it("returns fallback when fetch throws", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Network error")
    );
    const result = await getTotalDownloads();
    expect(result).toBe(52);
  });

  it("handles partial failures (some packages fail, some succeed)", async () => {
    let callIndex = 0;
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async () => {
        callIndex++;
        if (callIndex <= 3) {
          return {
            ok: true,
            text: async () => badgeSvg("5M"),
          };
        }
        return { ok: false };
      }
    );

    // 3 succeed * 5M = 15M, 3 fail = 0 => total 15M => 15
    const result = await getTotalDownloads();
    expect(result).toBe(15);
  });

  it("handles rejected promises in allSettled", async () => {
    let callIndex = 0;
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async () => {
        callIndex++;
        if (callIndex <= 3) {
          return {
            ok: true,
            text: async () => badgeSvg("10M"),
          };
        }
        throw new Error("Package not found");
      }
    );

    // 3 succeed * 10M = 30M, 3 rejected = 0 => total 30M => 30
    const result = await getTotalDownloads();
    expect(result).toBe(30);
  });

  it("handles SVG with no parseable badge value", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async () => ({
        ok: true,
        text: async () => "<svg><text>no numbers here</text></svg>",
      })
    );
    // All return 0 due to no match, total = 0 => fallback
    const result = await getTotalDownloads();
    expect(result).toBe(52);
  });

  it("returns exactly 1 when total is between 1M and 2M", async () => {
    // 250k per package * 6 = 1.5M => floor = 1
    mockAllPackages("250k");
    const result = await getTotalDownloads();
    expect(result).toBe(1);
  });

  it("parses plain number badge values without suffix", async () => {
    // 500 per package * 6 = 3000 => floor(0.003) = 0 => fallback
    mockAllPackages("500");
    const result = await getTotalDownloads();
    expect(result).toBe(52);
  });

  it("returns fallback when allSettled itself throws", async () => {
    const original = Promise.allSettled;
    Promise.allSettled = () => { throw new Error("unexpected"); };
    const result = await getTotalDownloads();
    expect(result).toBe(52);
    Promise.allSettled = original;
  });
});
