import { describe, it, expect } from "vitest";
import { parseNumberLike, formatCompactCurrency } from "@/shared/utils/price-format";

describe("parseNumberLike", () => {
  it("returns null for null", () => {
    expect(parseNumberLike(null)).toBeNull();
  });

  it("returns null for undefined", () => {
    expect(parseNumberLike(undefined)).toBeNull();
  });

  it("parses a plain number", () => {
    expect(parseNumberLike(42)).toBe(42);
  });

  it("parses zero", () => {
    expect(parseNumberLike(0)).toBe(0);
  });

  it("parses negative numbers", () => {
    expect(parseNumberLike(-10)).toBe(-10);
  });

  it("returns null for NaN", () => {
    expect(parseNumberLike(NaN)).toBeNull();
  });

  it("returns null for Infinity", () => {
    expect(parseNumberLike(Infinity)).toBeNull();
  });

  it("returns null for -Infinity", () => {
    expect(parseNumberLike(-Infinity)).toBeNull();
  });

  it("parses a numeric string", () => {
    expect(parseNumberLike("42")).toBe(42);
  });

  it("parses a string with dollar sign", () => {
    expect(parseNumberLike("$100")).toBe(100);
  });

  it("parses a string with commas", () => {
    expect(parseNumberLike("1,000,000")).toBe(1000000);
  });

  it("parses a string with dollar sign and commas", () => {
    expect(parseNumberLike("$1,234,567")).toBe(1234567);
  });

  it("parses a string with spaces", () => {
    expect(parseNumberLike(" 42 ")).toBe(42);
  });

  it("returns null for non-numeric string", () => {
    expect(parseNumberLike("hello")).toBeNull();
  });

  it("returns null for boolean", () => {
    expect(parseNumberLike(true)).toBeNull();
  });

  it("returns null for object", () => {
    expect(parseNumberLike({})).toBeNull();
  });

  it("parses decimal string", () => {
    expect(parseNumberLike("3.14")).toBe(3.14);
  });

  it("parses negative string", () => {
    expect(parseNumberLike("-50")).toBe(-50);
  });
});

describe("formatCompactCurrency", () => {
  it("formats millions", () => {
    expect(formatCompactCurrency(10000000)).toBe("$10M");
  });

  it("formats billions", () => {
    expect(formatCompactCurrency(1000000000)).toBe("$1B");
  });

  it("formats thousands", () => {
    expect(formatCompactCurrency(5000)).toBe("$5K");
  });

  it("formats zero", () => {
    // Zero returns "$0.0" with decimal in compact notation
    expect(formatCompactCurrency(0)).toBe("$0.0");
  });

  it("formats small numbers without compact notation", () => {
    expect(formatCompactCurrency(42)).toBe("$42.0");
  });

  it("formats string input with dollar sign", () => {
    expect(formatCompactCurrency("$1,000,000")).toBe("$1M");
  });

  it("returns empty string for null", () => {
    expect(formatCompactCurrency(null)).toBe("");
  });

  it("returns the string value for non-parseable string", () => {
    expect(formatCompactCurrency("hello")).toBe("hello");
  });

  it("formats with different currency", () => {
    const result = formatCompactCurrency(1000000, { currency: "EUR" });
    // EUR formatting varies by runtime but should contain a number
    expect(result).toMatch(/1M/);
  });

  it("formats fractional millions correctly (removes .0)", () => {
    // 10,000,000 → "$10M" (not "$10.0M")
    expect(formatCompactCurrency(10000000)).toBe("$10M");
  });

  it("formats 1.5 million with decimal", () => {
    expect(formatCompactCurrency(1500000)).toBe("$1.5M");
  });

  it("formats negative values", () => {
    const result = formatCompactCurrency(-5000000);
    expect(result).toContain("5M");
  });

  it("handles undefined input", () => {
    expect(formatCompactCurrency(undefined)).toBe("");
  });

  it("formats hundreds", () => {
    expect(formatCompactCurrency(500)).toBe("$500.0");
  });

  it("formats trillions", () => {
    expect(formatCompactCurrency(1000000000000)).toBe("$1T");
  });

  it("formats decimal thousands", () => {
    expect(formatCompactCurrency(1500)).toBe("$1.5K");
  });

  it("formats decimal billions", () => {
    expect(formatCompactCurrency(2500000000)).toBe("$2.5B");
  });

  it("handles empty string input", () => {
    // Empty string is parsed as 0 by parseNumberLike
    expect(formatCompactCurrency("")).toBe("$0.0");
  });

  it("handles array input", () => {
    // Array is not parseable, so it returns the value itself (as any)
    const result = formatCompactCurrency([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it("formats negative thousands", () => {
    const result = formatCompactCurrency(-3000);
    expect(result).toContain("3K");
  });

  it("formats very small decimals", () => {
    const result = formatCompactCurrency(0.99);
    expect(result).toBe("$1.0");
  });
});
