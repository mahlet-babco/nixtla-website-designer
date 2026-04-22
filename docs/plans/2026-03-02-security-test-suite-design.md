# Security Test Suite Design

**Goal:** Add a comprehensive security test suite (`bun run test:security`) that validates the site would pass a strict pentest, covering auth bypass, security headers (CSP, CORS, X-Frame-Options), cookie integrity, input validation, error leakage, rate limiting, and dependency vulnerabilities. Run both locally and in CI before deployment.

**Architecture:** Two-layer testing (Vitest unit/integration + Playwright E2E against live dev server) plus a CI dependency audit step. Security headers (CSP, X-Frame-Options, etc.) are added via `next.config.mjs` `headers()` and the proxy. A new `test:security` script orchestrates both layers. A new CI job gates deployment on all security tests passing.

**Tech Stack:** Vitest, Playwright, Next.js headers config, `bun audit`

---

## 1. Security Headers Implementation

### CSP Policy (via `next.config.mjs` `headers()`)

Based on a full audit of external resources loaded by the site:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval' https://plausible.io https://*.googletagmanager.com https://o4510868708392960.ingest.us.sentry.io https://js.hsforms.net https://cdn.vercel-insights.com https://va.vercel-analytics.com;
  connect-src 'self' https://plausible.io https://api.hubapi.com https://api.nixtla.io https://api.exa.ai https://status.nixtla.io https://img.shields.io https://*.supabase.co https://o4510868708392960.ingest.us.sentry.io https://api.anthropic.com https://*.modal.com https://nixtla-blog.vercel.app https://cdn.vercel-insights.com https://va.vercel-analytics.com;
  img-src 'self' https://badges.oneleet.com https://nixtla-blog.vercel.app data: blob:;
  font-src 'self';
  style-src 'self' 'unsafe-inline';
  frame-src 'self';
  object-src 'none';
  base-uri 'self';
  form-action 'self' https://api.hubapi.com;
  upgrade-insecure-requests;
```

**Notes:**
- `'unsafe-inline'` in script-src is needed for Next.js inline scripts and GTM
- `'unsafe-eval'` may be needed for Next.js dev mode; we can restrict in production
- All fonts are local (no external font-src needed)
- `blob:` in img-src for dynamically generated images

### Other Security Headers

| Header | Value |
|--------|-------|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-DNS-Prefetch-Control` | `on` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

### CORS Policy

API routes (`/api/*`) should include:
- No `Access-Control-Allow-Origin: *` on admin endpoints
- Admin API routes: no CORS headers (same-origin only)
- Public API routes (status, etc.): `Access-Control-Allow-Origin` restricted to site origin

Implemented via the proxy function for API routes.

### Where Headers Are Set

- **`next.config.mjs` `headers()` function** — sets CSP and other security headers for all routes
- **`src/proxy.ts`** — adds CORS restrictions on API routes
- **No `X-Powered-By`** — Next.js already suppresses this by default

## 2. Test Organization

### Vitest Layer (`src/__tests__/security/`)

| File | What It Tests |
|------|---------------|
| `xss-injection.test.ts` | **Existing** — slugify sanitization, API response safety |
| `auth-bypass.test.ts` | Proxy auth gate bypass attempts |
| `cookie-security.test.ts` | HMAC token integrity, edge cases |
| `input-validation.test.ts` | Validation bounds, SQL injection strings |
| `error-leakage.test.ts` | API error response sanitization |
| `rate-limiting.test.ts` | Rate limiter behavior and window expiry |

### Playwright Layer (`e2e/security/`)

| File | What It Tests |
|------|---------------|
| `xss.spec.ts` | **Existing** — XSS payloads in URLs |
| `admin-protection.spec.ts` | Admin routes block unauthenticated requests |
| `headers.spec.ts` | Security headers present in HTTP responses |
| `rate-limiting.spec.ts` | Live 429 verification |
| `cookie-flags.spec.ts` | Cookie attributes on real responses |
| `error-responses.spec.ts` | No stack traces or sensitive info in errors |

### CI Layer

| Check | How |
|-------|-----|
| Dependency vulnerabilities | `bun audit` (or `npm audit --audit-level=high`) |

## 3. Script & CI

### package.json

```json
"test:security": "vitest run src/__tests__/security/ && bunx playwright test e2e/security/"
```

### CI Job (`.github/workflows/test.yml`)

New `security` job that:
1. Runs `bun audit` for dependency vulnerabilities
2. Runs Vitest security tests
3. Starts dev server, runs Playwright security tests
4. Uploads playwright report
5. Runs on every PR and push to main

## 4. Fixes Required

### `e2e/global-setup.ts`

Currently sets preview cookie with raw password. Must use `createPreviewToken(PREVIEW_PASSWORD)` to match the HMAC verification in proxy.

## 5. Pentest Coverage Matrix

| OWASP Category | Coverage |
|----------------|----------|
| A01 Broken Access Control | auth-bypass tests, admin-protection E2E |
| A02 Cryptographic Failures | cookie-security (HMAC), cookie-flags E2E |
| A03 Injection | xss-injection, input-validation, xss E2E |
| A04 Insecure Design | rate-limiting tests + E2E |
| A05 Security Misconfiguration | headers E2E, error-leakage, error-responses E2E |
| A06 Vulnerable Components | dependency audit in CI |
| A07 Auth Failures | auth-bypass, admin-protection E2E |
| A08 Data Integrity | HMAC token verification |
| A09 Logging Failures | (existing analytics/logging infrastructure) |
| A10 SSRF | (N/A — no user-supplied URL fetching) |
