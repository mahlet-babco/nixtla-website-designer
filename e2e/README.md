# E2E Tests

Playwright end-to-end tests for the Nixtla web app.

## Test Structure

```
e2e/
├── helpers/
│   ├── auth.ts          # Programmatic Supabase sign-in helper
│   └── index.ts         # Re-exports
├── auth/
│   ├── dashboard.spec.ts
│   ├── login-logout.spec.ts
│   └── full-lifecycle.spec.ts   # Full credential lifecycle test
├── admin/
│   └── rate-limits.spec.ts
├── dashboard/
│   ├── api-keys-authenticated.spec.ts
│   └── api-keys-unauthenticated.spec.ts
├── integration/
│   └── nixtla-api-rate-limits.spec.ts
├── global-setup.ts
└── .auth/               # Generated auth state (gitignored)
```

## Running Tests

```bash
# All tests
bunx playwright test

# Specific file
bunx playwright test e2e/auth/full-lifecycle.spec.ts

# With UI
bunx playwright test --ui
```

## Credentials & Secrets

Authenticated E2E tests use programmatic Supabase sign-in. Credentials are resolved in this order:

1. **Programmatic sign-in** — `global-setup.ts` signs in via Supabase email/password using `E2E_USER_EMAIL` / `E2E_USER_PASSWORD` (regular user) and `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` (admin user).
2. **`auth.ts` helper** — used by individual spec files to sign in the test user via `E2E_SUPABASE_URL` and `E2E_SUPABASE_ANON_KEY`.

This means tests are **self-contained**: they sign in, create API keys, test them, and clean up — no pre-seeded secrets required beyond the test user passwords.

### GitHub Actions Secrets/Vars

The following secrets must be set for authenticated tests to run in CI:

| Secret | Value | Required |
|--------|-------|---------|
| `E2E_USER_EMAIL` | Regular test user email (e.g. `tester@nofromnixtla.com`) | Optional (has default) |
| `E2E_USER_PASSWORD` | Regular test user password (see 1Password) | **Required** for user auth tests |
| `E2E_ADMIN_EMAIL` | Admin test user email (e.g. `tester@nixtla.io`) | Optional (has default) |
| `E2E_ADMIN_PASSWORD` | Admin test user password (see 1Password) | **Required** for admin auth tests |
| `E2E_SUPABASE_URL` | Supabase project URL | **Required** for `auth.ts` helper |
| `E2E_SUPABASE_ANON_KEY` | Supabase anon (publishable) key | **Required** for `auth.ts` helper |
| `E2E_TEST_EMAIL` | Email for `auth.ts` sign-in helper | Optional (defaults to `testdev@nixtla.io`) |
| `E2E_TEST_PASSWORD` | Password for `auth.ts` sign-in helper | **Required** for `auth.ts` helper |
| `E2E_TEST_USER_ID` | `247177` | Optional (has default) |
| `E2E_TEST_TEAM_ID` | `246590` | Optional (has default) |
| `E2E_NIXTLA_API_BASE_URL` | `https://nixtla-dev--timegpt-middleware.modal.run` | Optional (has default) |

Tests gracefully **skip** if sign-in fails (e.g. passwords not set in CI).

### Test User

- **Email:** `testdev@nixtla.io`
- **Supabase Project:** DEV (`dwkljdggaidslgnkpuak`)
- **User ID:** `247177` / **Team ID:** `246590`
- **Admin access:** yes — `@nixtla.io` domain qualifies as admin in proxy middleware
- **Rate limits:** 10,000/month, 200/minute (restored after each test run)

## Full Lifecycle Test (`e2e/auth/full-lifecycle.spec.ts`)

This is the primary integration test. It runs serially and covers:

1. Sign in via Supabase email/password
2. Create a Nixtla API key via the web app API
3. Verify the key works against the Nixtla forecasting API
4. Set monthly rate limit to 0 → verify API returns 429
5. Restore rate limit → verify API succeeds again
6. Set limit to 2 → verify 3rd call returns 429
7. Delete the created API key
8. Verify admin rate limit management works

All steps clean up after themselves in `afterAll`, even if tests fail.
