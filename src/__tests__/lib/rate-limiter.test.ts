import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { RateLimiter } from "@/shared/lib/rate-limiter";

describe("RateLimiter (via rate-limiter.ts)", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter({ windowMs: 60_000, maxRequests: 30 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the limit", () => {
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(29);
  });

  it("tracks remaining count correctly", () => {
    for (let i = 0; i < 10; i++) limiter.check("1.2.3.4");
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(19);
  });

  it("blocks requests after 30 in the window", () => {
    for (let i = 0; i < 30; i++) limiter.check("1.2.3.4");
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it("tracks separate IPs independently", () => {
    for (let i = 0; i < 30; i++) limiter.check("1.2.3.4");
    expect(limiter.check("1.2.3.4").allowed).toBe(false);
    // Different IP should still be allowed
    expect(limiter.check("5.6.7.8").allowed).toBe(true);
  });

  it("allows requests after the window expires", () => {
    vi.useFakeTimers();
    for (let i = 0; i < 30; i++) limiter.check("1.2.3.4");
    expect(limiter.check("1.2.3.4").allowed).toBe(false);

    vi.advanceTimersByTime(61_000);
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
  });

  it("calculates retryAfter correctly when blocked", () => {
    vi.useFakeTimers();
    for (let i = 0; i < 30; i++) limiter.check("1.2.3.4");
    // Advance 30 seconds into the window
    vi.advanceTimersByTime(30_000);
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(false);
    // Should have ~30 seconds left in the window
    expect(result.retryAfter).toBeGreaterThan(0);
    expect(result.retryAfter).toBeLessThanOrEqual(60);
  });

  it("cleans up expired entries from the store", () => {
    vi.useFakeTimers();
    limiter.check("1.2.3.4");
    vi.advanceTimersByTime(61_000);
    limiter.cleanup();
    // After cleanup + window expiry, the slot is freed
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(29);
  });

  it("handles 'unknown' key (no IP fallback) without throwing", () => {
    const result = limiter.check("unknown");
    expect(result.allowed).toBe(true);
  });
});
