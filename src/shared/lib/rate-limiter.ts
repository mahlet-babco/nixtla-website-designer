/**
 * Re-exports from rate-limit.ts for named-module consumers.
 * All limiter singletons are defined in rate-limit.ts to keep cleanup
 * scheduling in one place.
 */
export { RateLimiter } from "@/shared/lib/rate-limit";
