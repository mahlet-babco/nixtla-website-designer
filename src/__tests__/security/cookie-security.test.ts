import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  createPreviewToken,
  verifyPreviewToken,
} from "@/shared/lib/preview-token";

const SECRET = "test-secret-key-for-hmac";
const ALT_SECRET = "different-secret-key";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// 1. HMAC token forgery resistance
// ---------------------------------------------------------------------------
describe("HMAC token forgery resistance", () => {
  it("rejects a token signed with a different secret", () => {
    const token = createPreviewToken(ALT_SECRET);
    expect(verifyPreviewToken(token, SECRET)).toBe(false);
  });

  it("rejects a token with swapped timestamp and signature", () => {
    const token = createPreviewToken(SECRET);
    const [timestamp, signature] = token.split(".");
    const swapped = `${signature}.${timestamp}`;
    expect(verifyPreviewToken(swapped, SECRET)).toBe(false);
  });

  it("rejects a token with extra segments (e.g. token.extra)", () => {
    const token = createPreviewToken(SECRET);
    const tampered = `${token}.extra-segment`;
    expect(verifyPreviewToken(tampered, SECRET)).toBe(false);
  });

  it("rejects a token containing null bytes", () => {
    const token = createPreviewToken(SECRET);
    const [timestamp, signature] = token.split(".");
    const withNull = `${timestamp}.\0${signature}`;
    expect(verifyPreviewToken(withNull, SECRET)).toBe(false);
  });

  it("rejects an extremely long token (overflow attempt, 10000 chars)", () => {
    const longToken = `${Date.now()}.${"a".repeat(10000)}`;
    expect(verifyPreviewToken(longToken, SECRET)).toBe(false);
  });

  it("rejects a token with a negative timestamp", () => {
    const token = createPreviewToken(SECRET);
    const signature = token.split(".")[1];
    const negativeToken = `-1.${signature}`;
    expect(verifyPreviewToken(negativeToken, SECRET)).toBe(false);
  });

  it("rejects a token with a non-numeric timestamp", () => {
    const token = createPreviewToken(SECRET);
    const signature = token.split(".")[1];
    const nonNumeric = `not-a-number.${signature}`;
    expect(verifyPreviewToken(nonNumeric, SECRET)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 2. Token expiration
// ---------------------------------------------------------------------------
describe("Token expiration", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("rejects a token older than maxAge (31 days elapsed, 30-day maxAge)", () => {
    const now = Date.now();
    vi.setSystemTime(now);

    const token = createPreviewToken(SECRET);

    // Advance clock by 31 days
    const thirtyOneDaysMs = 31 * 24 * 60 * 60 * 1000;
    vi.advanceTimersByTime(thirtyOneDaysMs);

    expect(verifyPreviewToken(token, SECRET, THIRTY_DAYS_MS)).toBe(false);
  });

  it("accepts a token within maxAge (29 days elapsed, 30-day maxAge)", () => {
    const now = Date.now();
    vi.setSystemTime(now);

    const token = createPreviewToken(SECRET);

    // Advance clock by 29 days
    const twentyNineDaysMs = 29 * 24 * 60 * 60 * 1000;
    vi.advanceTimersByTime(twentyNineDaysMs);

    expect(verifyPreviewToken(token, SECRET, THIRTY_DAYS_MS)).toBe(true);
  });

  it("accepts a token with a very large maxAge (effectively unlimited)", () => {
    const now = Date.now();
    vi.setSystemTime(now);

    const token = createPreviewToken(SECRET);

    // Advance clock by 365 days
    const oneYearMs = 365 * 24 * 60 * 60 * 1000;
    vi.advanceTimersByTime(oneYearMs);

    // Pass a maxAge larger than the elapsed time
    const twoYearsMs = 2 * 365 * 24 * 60 * 60 * 1000;
    expect(verifyPreviewToken(token, SECRET, twoYearsMs)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 3. Timing attack resistance
// ---------------------------------------------------------------------------
describe("Timing attack resistance", () => {
  it("all generated signatures are exactly 64 hex chars for the same secret", () => {
    const timestamps = [Date.now(), 0, 1, 999999999999999, 1234567890123];

    for (const ts of timestamps) {
      const token = createPreviewToken(SECRET, ts);
      const signature = token.split(".")[1];
      expect(signature).toHaveLength(64);
      expect(signature).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it("signatures for different secrets are always the same length", () => {
    const secrets = [
      "short",
      "a-much-longer-secret-key-that-is-different",
      "another-key-entirely-with-special-chars-!@#$%",
      "",
      "x".repeat(1000),
    ];

    const ts = Date.now();
    const lengths = secrets.map((s) => {
      const token = createPreviewToken(s, ts);
      return token.split(".")[1].length;
    });

    // All signatures must be 64 hex chars regardless of secret
    for (const len of lengths) {
      expect(len).toBe(64);
    }
  });

  it("verifyPreviewToken rejects wrong signatures of the correct length (constant-time comparison)", () => {
    const ts = Date.now();
    const token = createPreviewToken(SECRET, ts);
    const [timestamp, realSig] = token.split(".");

    // Create a wrong signature of exactly the same length (64 hex chars)
    const wrongSig = "0".repeat(64);
    expect(wrongSig).toHaveLength(realSig.length);

    const forgedToken = `${timestamp}.${wrongSig}`;
    expect(verifyPreviewToken(forgedToken, SECRET)).toBe(false);
  });
});
