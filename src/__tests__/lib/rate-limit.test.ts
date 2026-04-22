import { describe, it, expect, beforeEach, vi } from "vitest";
import { RateLimiter } from "@/shared/lib/rate-limit";

describe("RateLimiter", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter({ windowMs: 60_000, maxRequests: 3 });
  });

  it("allows requests under the limit", () => {
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
  });

  it("blocks requests over the limit", () => {
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it("tracks separate keys independently", () => {
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    const result = limiter.check("5.6.7.8");
    expect(result.allowed).toBe(true);
  });

  it("allows requests after window expires", () => {
    vi.useFakeTimers();
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    limiter.check("1.2.3.4");
    expect(limiter.check("1.2.3.4").allowed).toBe(false);

    vi.advanceTimersByTime(61_000);
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    vi.useRealTimers();
  });

  it("cleans up expired entries", () => {
    vi.useFakeTimers();
    limiter.check("1.2.3.4");
    vi.advanceTimersByTime(61_000);
    limiter.cleanup();
    const result = limiter.check("1.2.3.4");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
    vi.useRealTimers();
  });
});
