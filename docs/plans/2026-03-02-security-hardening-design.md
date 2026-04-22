# Security Hardening Design — /admin & /dashboard Routes

**Date:** 2026-03-02
**Status:** Approved
**Scope:** Critical & high security issues for pentest readiness

## Problem

The `/admin` and `/dashboard` routes rely on client-side React gates (AdminGate, AuthGate) for access control. A pentester can bypass these entirely. Additionally, no rate limiting exists on any API endpoint, input validation is missing bounds, and the preview auth cookie stores the plaintext password.

## Architecture

```mermaid
flowchart TD
    REQ[Incoming Request] --> MW[middleware.ts]
    MW -->|public route| PAGE[Next.js Page/API]
    MW -->|/dashboard/*| CHECK_COOKIE{Supabase cookie?}
    MW -->|/admin/*| CHECK_ADMIN{Cookie + @nixtla.io?}
    MW -->|/api/admin/*| CHECK_API{Bearer + @nixtla.io?}

    CHECK_COOKIE -->|missing| REDIRECT_LOGIN[Redirect → /preview-auth]
    CHECK_COOKIE -->|valid| RL[Rate Limiter]

    CHECK_ADMIN -->|missing| REDIRECT_LOGIN
    CHECK_ADMIN -->|wrong domain| REDIRECT_DASH[Redirect → /dashboard]
    CHECK_ADMIN -->|valid| RL

    CHECK_API -->|invalid| JSON_401[401 JSON]
    CHECK_API -->|wrong domain| JSON_403[403 JSON]
    CHECK_API -->|valid| RL

    RL -->|under limit| PAGE
    RL -->|over limit| JSON_429[429 Too Many Requests]
```

## Changes

### 1. Next.js Middleware (`src/middleware.ts`)

- Runs at the edge on matched routes only
- **Dashboard routes** (`/dashboard/*`): verify Supabase auth cookie exists
- **Admin routes** (`/admin/*`): verify cookie + call `getUser()` to check `@nixtla.io` domain
- **Admin API routes** (`/api/admin/*`): verify Bearer token + domain check
- API routes get JSON responses; page routes get redirects
- `matcher` config: `['/dashboard/:path*', '/admin/:path*', '/api/admin/:path*']`

### 2. Rate Limiter (`src/lib/rate-limit.ts`)

- In-memory sliding window, keyed by IP
- Auto-cleanup of expired entries every 60 seconds
- Configurable limits per route pattern:
  - `/api/admin/*`: 60 req/min
  - `/api/keys/*`: 30 req/min
  - `/api/user/onboard`: 5 req/min
  - `/preview-auth`: 10 req/min
- Returns 429 with `Retry-After` header
- Applied in middleware for protected routes, and as a helper in individual API routes

### 3. Input Validation Bounds

**`/api/admin/users/[id]/rate-limits` PATCH:**
- `rateLimitMonth`: integer, 0 ≤ x ≤ 10,000,000
- `rateLimitMinute`: integer, 0 ≤ x ≤ 10,000

**`/api/admin/users/[id]/rate-limits/overrides` POST:**
- Same bounds on `temporaryLimit` and `revertLimit`
- `expiresAt`: valid ISO 8601 date, must be in the future

**`/api/user/onboard` POST:**
- `name`: string, max 200 chars
- `email`: string, max 320 chars

### 4. Preview Auth Cookie Fix

Replace plaintext password in cookie with HMAC-signed token:
- Cookie value: `{timestamp}.{hmac_sha256(timestamp, PREVIEW_PASSWORD)}`
- Verification: recompute HMAC, compare, check timestamp within maxAge
- Password never leaves the server as a cookie value

### 5. Error Information Leakage

- `/api/admin/users` route: replace `error.message` in 500 response with generic message
- Keep `console.error` for server-side debugging

## Files Modified

| File | Change |
|------|--------|
| `src/middleware.ts` (new) | Edge middleware for route protection + rate limiting |
| `src/lib/rate-limit.ts` (new) | In-memory sliding window rate limiter |
| `src/app/preview-auth/actions.ts` | HMAC-signed cookie instead of plaintext |
| `src/app/api/admin/users/[id]/rate-limits/route.ts` | Input bounds validation |
| `src/app/api/admin/users/[id]/rate-limits/overrides/route.ts` | Input bounds + date validation |
| `src/app/api/admin/users/route.ts` | Fix error info leakage |
| `src/app/api/user/onboard/route.ts` | Input length validation |

## Security Checklist

- [x] Server-side auth on all protected routes (middleware)
- [x] Admin domain check at edge (not just client-side)
- [x] Rate limiting on sensitive endpoints
- [x] Input validation with bounds
- [x] No sensitive data in error responses
- [x] Secure cookie handling (HMAC, httpOnly, secure, sameSite)
- [x] No new infrastructure dependencies
