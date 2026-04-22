import { describe, it, expect } from "vitest";
import { generateFutureDates } from "@/shared/lib/generate-future-dates";

describe("generateFutureDates", () => {
  const base = "2025-01-15";

  it("generates daily dates (D)", () => {
    const dates = generateFutureDates(base, "D", 3);
    expect(dates).toEqual(["2025-01-16", "2025-01-17", "2025-01-18"]);
  });

  it("generates weekly dates (W)", () => {
    const dates = generateFutureDates(base, "W", 2);
    expect(dates).toEqual(["2025-01-22", "2025-01-29"]);
  });

  it("generates monthly dates (MS)", () => {
    const dates = generateFutureDates(base, "MS", 3);
    expect(dates).toEqual(["2025-02-15", "2025-03-15", "2025-04-15"]);
  });

  it("generates monthly dates (M)", () => {
    const dates = generateFutureDates(base, "M", 2);
    expect(dates).toEqual(["2025-02-15", "2025-03-15"]);
  });

  it("generates quarterly dates (QS)", () => {
    const dates = generateFutureDates(base, "QS", 2);
    expect(dates).toEqual(["2025-04-15", "2025-07-15"]);
  });

  it("generates quarterly dates (Q)", () => {
    const dates = generateFutureDates(base, "Q", 2);
    expect(dates).toEqual(["2025-04-15", "2025-07-15"]);
  });

  it("generates yearly dates (YS)", () => {
    const dates = generateFutureDates(base, "YS", 2);
    expect(dates).toEqual(["2026-01-15", "2027-01-15"]);
  });

  it("generates yearly dates (Y)", () => {
    const dates = generateFutureDates(base, "Y", 2);
    expect(dates).toEqual(["2026-01-15", "2027-01-15"]);
  });

  it("generates minutely dates with time component (T)", () => {
    const dates = generateFutureDates("2025-01-15T10:30:00Z", "T", 3);
    expect(dates).toEqual([
      "2025-01-15T10:31:00",
      "2025-01-15T10:32:00",
      "2025-01-15T10:33:00",
    ]);
  });

  it("generates hourly dates with time component (H)", () => {
    const dates = generateFutureDates("2025-01-15T10:00:00Z", "H", 3);
    expect(dates).toEqual([
      "2025-01-15T11:00:00",
      "2025-01-15T12:00:00",
      "2025-01-15T13:00:00",
    ]);
  });

  it("handles lowercase frequency", () => {
    const dates = generateFutureDates(base, "d", 2);
    expect(dates).toEqual(["2025-01-16", "2025-01-17"]);
  });

  it("falls back to daily for unknown frequency", () => {
    const dates = generateFutureDates(base, "X", 2);
    expect(dates).toEqual(["2025-01-16", "2025-01-17"]);
  });

  it("returns empty array for count=0", () => {
    expect(generateFutureDates(base, "D", 0)).toEqual([]);
  });
});
