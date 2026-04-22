import { describe, it, expect } from "vitest";
import {
  getISOWeekKey,
  getBucketKey,
  generateAllBuckets,
  getStartDate,
} from "@/shared/lib/usage-bucketing";

describe("getISOWeekKey", () => {
  it("returns correct ISO week for a known date", () => {
    // 2026-01-05 is a Monday in W02
    expect(getISOWeekKey(new Date("2026-01-05"))).toBe("2026-W02");
  });

  it("returns W01 for Jan 1 when it falls mid-week", () => {
    // 2026-01-01 is a Thursday → W01
    expect(getISOWeekKey(new Date("2026-01-01"))).toBe("2026-W01");
  });
});

describe("getBucketKey", () => {
  const ts = "2026-03-15T14:30:00Z";

  it("returns hourly bucket", () => {
    expect(getBucketKey(ts, "hourly")).toBe("2026-03-15T14:00");
  });

  it("returns daily bucket", () => {
    expect(getBucketKey(ts, "daily")).toBe("2026-03-15");
  });

  it("returns weekly bucket", () => {
    const result = getBucketKey(ts, "weekly");
    expect(result).toMatch(/^\d{4}-W\d{2}$/);
  });

  it("returns monthly bucket", () => {
    expect(getBucketKey(ts, "monthly")).toBe("2026-03");
  });

  it("returns yearly bucket", () => {
    expect(getBucketKey(ts, "yearly")).toBe("2026");
  });
});

describe("generateAllBuckets", () => {
  it("uses current date when no now parameter provided", () => {
    const buckets = generateAllBuckets("yearly");
    expect(buckets.length).toBe(5);
    expect(buckets[4]).toBe(`${new Date().getFullYear()}`);
  });

  const fixedNow = new Date("2026-03-15T10:00:00Z");

  it("generates hourly buckets for today", () => {
    const buckets = generateAllBuckets("hourly", fixedNow);
    expect(buckets.length).toBe(11); // hours 0-10
    expect(buckets[0]).toBe("2026-03-15T00:00");
    expect(buckets[10]).toBe("2026-03-15T10:00");
  });

  it("generates 7 daily buckets", () => {
    const buckets = generateAllBuckets("daily", fixedNow);
    expect(buckets.length).toBe(7);
  });

  it("generates 12 weekly buckets", () => {
    const buckets = generateAllBuckets("weekly", fixedNow);
    expect(buckets.length).toBe(12);
    // Should be sorted ascending
    for (let i = 1; i < buckets.length; i++) {
      expect(buckets[i] > buckets[i - 1]).toBe(true);
    }
  });

  it("generates 12 monthly buckets", () => {
    const buckets = generateAllBuckets("monthly", fixedNow);
    expect(buckets.length).toBe(12);
    expect(buckets[11]).toBe("2026-03");
  });

  it("generates 5 yearly buckets", () => {
    const buckets = generateAllBuckets("yearly", fixedNow);
    expect(buckets.length).toBe(5);
    expect(buckets[0]).toBe("2022");
    expect(buckets[4]).toBe("2026");
  });
});

describe("getStartDate", () => {
  it("returns a Date for hourly period", () => {
    const result = getStartDate("hourly");
    expect(result).toBeInstanceOf(Date);
  });

  it("returns a Date for daily period", () => {
    const result = getStartDate("daily");
    expect(result).toBeInstanceOf(Date);
    // Should be ~7 days ago
    const diff = Date.now() - result.getTime();
    expect(diff).toBeGreaterThan(6 * 86400000);
    expect(diff).toBeLessThan(8 * 86400000);
  });

  it("returns a Date for weekly period", () => {
    const result = getStartDate("weekly");
    expect(result).toBeInstanceOf(Date);
  });

  it("returns a Date for monthly period", () => {
    const result = getStartDate("monthly");
    expect(result).toBeInstanceOf(Date);
  });

  it("returns a Date for yearly period", () => {
    const result = getStartDate("yearly");
    expect(result).toBeInstanceOf(Date);
    expect(result.getFullYear()).toBe(new Date().getFullYear() - 4);
  });
});
