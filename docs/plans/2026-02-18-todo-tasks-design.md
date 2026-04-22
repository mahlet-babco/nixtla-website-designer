# TODO Tasks Design Doc

**Date:** 2026-02-18
**Scope:** 6 tasks from TODO.md — TS conversion, docs links fix, testing improvements

## Phase 1: JS to TS Conversion

Convert all 126 `.js` files under `src/` to `.ts`/`.tsx`. Files with JSX get `.tsx`, others get `.ts`.

**Batches:**
- A: Utility/config files (`src/lib/`, `src/hooks/`, `robots.js`, `sitemap.js`, `route.js`)
- B: UI/layout components (`src/components/home/`, `src/components/layout/`, etc.)
- C: Page files (`src/app/` pages)
- D: Remaining components (`BlogCharts/`, `sales/`, `success-stories/`, etc.)

**Typing strategy:** Add explicit types where TypeScript cannot infer them. Use existing type definitions in `src/types/`. Avoid `any` — use proper interfaces/types. For component props, define inline prop types or extract to interfaces when complex.

**Verification:** `bun run dev` + `bun run build` after each batch. Existing tests must continue passing.

## Phase 2: Fix Docs Links

Change navigation links only (3 files). Leave `/documentation` route infrastructure intact.

| File | Current | New |
|------|---------|-----|
| `developers.js` | `/documentation/timegpt/...` | `https://nixtla.io/docs/timegpt/...` |
| `Navbar.tsx` | `/documentation/timegpt` | `https://nixtla.io/docs/timegpt` |
| `Footer.tsx` | `/documentation/...` links | `https://nixtla.io/docs/...` |

## Phase 3: Testing Improvements

### Task 3: Security Tests
- XSS: Test that form inputs sanitize `<script>` tags and event handlers
- Injection: Test API endpoints reject malicious payloads
- CSRF: Verify forms include proper protection

### Task 4: Dashboard Auth Tests
- Test redirect behavior when unauthenticated
- Test cookie-based auth flow
- Test protected route access with/without valid session

### Task 5: Component Test Coverage
- Add unit tests for homepage components: Header, Logos, Stats, Industries, SuccessStories, Testimonials, Pricing, CTA
- Add tests for other untested components as needed to hit 90% coverage

### Task 6: Replace waitForTimeout
- Audit all e2e tests for `waitForTimeout` usage
- Replace with `waitForSelector`, `waitForResponse`, `waitForLoadState`, or `expect().toBeVisible()`

### Task 7: Parameterized Route Tests
- Test all 13 SUCCESS_STORY_SLUGS return 200
- Test all 6 DASHBOARD_ROUTES redirect to login when unauthenticated
- Test all 8 DOC_LIBRARIES load their documentation pages
