import { describe, it, expect } from "vitest";
import {
  validateRateLimits,
  validateOverrideInput,
  validateOnboardInput,
} from "@/shared/lib/validation";

describe("validateRateLimits", () => {
  it("accepts valid rate limits", () => {
    expect(validateRateLimits(1000, 60)).toBeNull();
  });

  it("rejects non-number rateLimitMonth", () => {
    expect(validateRateLimits("1000" as any, 60)).toBe(
      "rateLimitMonth must be a number"
    );
  });

  it("rejects negative rateLimitMonth", () => {
    expect(validateRateLimits(-1, 60)).toBe(
      "rateLimitMonth must be between 0 and 10000000"
    );
  });

  it("rejects rateLimitMonth over max", () => {
    expect(validateRateLimits(10_000_001, 60)).toBe(
      "rateLimitMonth must be between 0 and 10000000"
    );
  });

  it("rejects non-integer rateLimitMonth", () => {
    expect(validateRateLimits(1.5, 60)).toBe(
      "rateLimitMonth must be an integer"
    );
  });

  it("rejects negative rateLimitMinute", () => {
    expect(validateRateLimits(1000, -1)).toBe(
      "rateLimitMinute must be between 0 and 10000"
    );
  });

  it("rejects rateLimitMinute over max", () => {
    expect(validateRateLimits(1000, 10_001)).toBe(
      "rateLimitMinute must be between 0 and 10000"
    );
  });

  it("rejects non-integer rateLimitMinute", () => {
    expect(validateRateLimits(1000, 1.5)).toBe(
      "rateLimitMinute must be an integer"
    );
  });

  it("accepts zero values", () => {
    expect(validateRateLimits(0, 0)).toBeNull();
  });

  it("accepts max values", () => {
    expect(validateRateLimits(10_000_000, 10_000)).toBeNull();
  });
});

describe("validateOverrideInput", () => {
  const futureDate = new Date(Date.now() + 86400000).toISOString();

  it("accepts valid override input", () => {
    expect(validateOverrideInput(5000, 1000, futureDate)).toBeNull();
  });

  it("rejects missing expiresAt", () => {
    expect(validateOverrideInput(5000, 1000, "")).toBe("expiresAt is required");
  });

  it("rejects invalid date format", () => {
    expect(validateOverrideInput(5000, 1000, "not-a-date")).toBe(
      "expiresAt must be a valid ISO date"
    );
  });

  it("rejects past date", () => {
    const pastDate = new Date(Date.now() - 86400000).toISOString();
    expect(validateOverrideInput(5000, 1000, pastDate)).toBe(
      "expiresAt must be in the future"
    );
  });

  it("rejects non-number temporaryLimit", () => {
    expect(validateOverrideInput("5000" as any, 1000, futureDate)).toBe(
      "temporaryLimit must be a number"
    );
  });

  it("rejects negative temporaryLimit", () => {
    expect(validateOverrideInput(-1, 1000, futureDate)).toBe(
      "temporaryLimit must be between 0 and 10000000"
    );
  });

  it("rejects non-number revertLimit", () => {
    expect(validateOverrideInput(5000, "1000" as any, futureDate)).toBe(
      "revertLimit must be a number"
    );
  });
});

describe("validateOnboardInput", () => {
  it("accepts valid input", () => {
    expect(validateOnboardInput("user@test.com", "Test User")).toBeNull();
  });

  it("rejects missing email", () => {
    expect(validateOnboardInput("", "Test User")).toBe("Email is required");
  });

  it("rejects email over 320 chars", () => {
    const longEmail = "a".repeat(321);
    expect(validateOnboardInput(longEmail, "Test")).toBe(
      "Email must be at most 320 characters"
    );
  });

  it("rejects name over 200 chars", () => {
    const longName = "a".repeat(201);
    expect(validateOnboardInput("test@test.com", longName)).toBe(
      "Name must be at most 200 characters"
    );
  });

  it("accepts null name", () => {
    expect(validateOnboardInput("test@test.com", null)).toBeNull();
  });

  it("accepts undefined name", () => {
    expect(validateOnboardInput("test@test.com", undefined)).toBeNull();
  });
});
