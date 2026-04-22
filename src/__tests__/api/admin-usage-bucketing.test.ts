import { describe, it, expect } from "vitest";
import {
  getISOWeekKey,
  getBucketKey,
  generateAllBuckets,
  getStartDate,
} from "@/shared/lib/usage-bucketing";

describe("ISO week bucketing", () => {
  it("getISOWeekKey returns correct week for known dates", () => {
    // 2024-01-01 is a Monday → Week 1 of 2024
    expect(getISOWeekKey(new Date("2024-01-01T00:00:00Z"))).toBe("2024-W01");
    // 2023-12-31 is a Sunday → ISO week: Thursday of that week is Dec 28 → 2023-W52
    expect(getISOWeekKey(new Date("2023-12-31T00:00:00Z"))).toBe("2023-W52");
    // 2024-12-31 is a Tuesday → Thursday of that week is Jan 2 2025 → 2025-W01
    expect(getISOWeekKey(new Date("2024-12-31T00:00:00Z"))).toBe("2025-W01");
  });

  it("generateAllBuckets weekly always produces exactly 12 unique weeks", () => {
    const testDates = [
      new Date("2024-01-01T00:00:00Z"),
      new Date("2024-01-07T23:59:59Z"),
      new Date("2024-06-15T12:00:00Z"),
      new Date("2024-12-31T00:00:00Z"),
      new Date("2025-01-01T00:00:00Z"),
      new Date("2026-03-16T00:00:00Z"),
    ];

    for (const date of testDates) {
      const buckets = generateAllBuckets("weekly", date);
      expect(buckets).toHaveLength(12);
      expect(new Set(buckets).size).toBe(12);
      expect([...buckets].sort()).toEqual(buckets);
    }
  });

  it("weekly buckets never have duplicates across many dates", () => {
    for (let day = 0; day < 730; day++) {
      const date = new Date(Date.UTC(2024, 0, 1 + day));
      const buckets = generateAllBuckets("weekly", date);
      expect(new Set(buckets).size).toBe(12);
      for (let i = 1; i < buckets.length; i++) {
        expect(buckets[i] > buckets[i - 1]).toBe(true);
      }
    }
  });

  it("getBucketKey correctly buckets different periods", () => {
    expect(getBucketKey("2024-06-15T14:23:45.000Z", "hourly")).toBe(
      "2024-06-15T14:00"
    );
    expect(getBucketKey("2024-06-15T14:23:45.000Z", "daily")).toBe(
      "2024-06-15"
    );
    expect(getBucketKey("2024-06-15T14:23:45.000Z", "monthly")).toBe("2024-06");
    expect(getBucketKey("2024-06-15T14:23:45.000Z", "yearly")).toBe("2024");
  });

  it("hourly buckets use UTC consistently", () => {
    // Verify that generateAllBuckets and getBucketKey agree on the same hour
    const now = new Date("2024-06-15T14:30:00Z");
    const buckets = generateAllBuckets("hourly", now);

    // Should have buckets 00:00 through 14:00
    expect(buckets).toHaveLength(15);
    expect(buckets[0]).toBe("2024-06-15T00:00");
    expect(buckets[14]).toBe("2024-06-15T14:00");

    // A timestamp in the 14th hour should bucket to 14:00
    const key = getBucketKey("2024-06-15T14:30:00.000Z", "hourly");
    expect(buckets).toContain(key);
  });

  it("getBucketKey handles weekly period", () => {
    expect(getBucketKey("2024-06-15T14:23:45.000Z", "weekly")).toBe("2024-W24");
  });

  it("generateAllBuckets daily returns last 7 days", () => {
    const now = new Date("2024-06-15T12:00:00Z");
    const buckets = generateAllBuckets("daily", now);
    expect(buckets).toHaveLength(7);
    expect(buckets[buckets.length - 1]).toBe("2024-06-15");
  });

  it("generateAllBuckets monthly returns 12 months", () => {
    const now = new Date("2024-06-15T12:00:00Z");
    const buckets = generateAllBuckets("monthly", now);
    expect(buckets).toHaveLength(12);
    expect(buckets[buckets.length - 1]).toBe("2024-06");
    expect(buckets[0]).toBe("2023-07");
  });

  it("generateAllBuckets yearly returns 5 years", () => {
    const now = new Date("2024-06-15T12:00:00Z");
    const buckets = generateAllBuckets("yearly", now);
    expect(buckets).toHaveLength(5);
    expect(buckets[buckets.length - 1]).toBe("2024");
    expect(buckets[0]).toBe("2020");
  });

  it("getStartDate returns correct start date for each period", () => {
    const hourly = getStartDate("hourly");
    expect(hourly).toBeInstanceOf(Date);
    // Should be start of today UTC
    const now = new Date();
    expect(hourly.getUTCFullYear()).toBe(now.getUTCFullYear());
    expect(hourly.getUTCMonth()).toBe(now.getUTCMonth());
    expect(hourly.getUTCDate()).toBe(now.getUTCDate());
    expect(hourly.getUTCHours()).toBe(0);
    expect(hourly.getUTCMinutes()).toBe(0);

    const daily = getStartDate("daily");
    expect(daily).toBeInstanceOf(Date);

    const weekly = getStartDate("weekly");
    expect(weekly).toBeInstanceOf(Date);

    const monthly = getStartDate("monthly");
    expect(monthly).toBeInstanceOf(Date);

    const yearly = getStartDate("yearly");
    expect(yearly).toBeInstanceOf(Date);
    // Should be Jan 1 of (currentYear - 4)
    expect(yearly.getFullYear()).toBe(new Date().getFullYear() - 4);
    expect(yearly.getMonth()).toBe(0);
    expect(yearly.getDate()).toBe(1);
  });
});
