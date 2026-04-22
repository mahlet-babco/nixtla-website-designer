interface RateLimitEntry {
  timestamps: number[];
}

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
}

export class RateLimiter {
  private store = new Map<string, RateLimitEntry>();
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
  }

  check(key: string): RateLimitResult {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    let entry = this.store.get(key);
    if (!entry) {
      entry = { timestamps: [] };
      this.store.set(key, entry);
    }

    // Remove timestamps outside the window
    entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

    if (entry.timestamps.length >= this.config.maxRequests) {
      const oldestInWindow = entry.timestamps[0];
      const retryAfter = Math.max(
        1,
        Math.ceil((oldestInWindow + this.config.windowMs - now) / 1000)
      );
      return { allowed: false, remaining: 0, retryAfter };
    }

    entry.timestamps.push(now);
    return {
      allowed: true,
      remaining: this.config.maxRequests - entry.timestamps.length,
      retryAfter: 0,
    };
  }

  cleanup(): void {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    for (const [key, entry] of this.store) {
      entry.timestamps = entry.timestamps.filter((t) => t > windowStart);
      if (entry.timestamps.length === 0) {
        this.store.delete(key);
      }
    }
  }
}

// Shared instances for different route groups
export const adminApiLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 60,
});

export const keysApiLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
});

export const onboardLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 5,
});

export const previewAuthLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
});

// Analytics / logs endpoint (proxy-level): generous limit for real browser usage but blocks
// automated flood attacks (30 events/min per IP is well above normal browsing).
export const logsApiLimiter = new RateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
});

// Run cleanup every 60 seconds to prevent memory leaks
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    adminApiLimiter.cleanup();
    keysApiLimiter.cleanup();
    onboardLimiter.cleanup();
    previewAuthLimiter.cleanup();
    logsApiLimiter.cleanup();
  }, 60_000);
}
