[x] create a new branch "free-trial-updates"

[x] in that branch, create a new route which is a copy of the book-a-call route, it should have literally the same things but the route would be "/book-a-free-trial"

[x] replace the hubspot form in there for this one https://app.hubspot.com/forms/45906594/new-editor/6949295d-ac5c-44d9-8cf6-cad9f8aa4be0?panel=logicWidget&tab=logicWidget https://rbxr6.share.hsforms.com/2aUkpXaxcRNmM9srZ-KpL4A the previous one was a legacy form, this one uses the new hubspot form builder, make sure the styles are applied correctly, the implementation we have for form styles was for legacy forms, keep that working but also add whatever needed to also make it work for this new form.

[x] add a new /free-trial route, which is an api route, should work on root and redirect to a given url, in this case it would be to /book-a-free-trial but that url needs to be a variable that we can later change. Redirect should maintain the same query parameters.

[x] we are going to change all the links to the dashboard to now go to /free-trial, those are in other repos so don't worry about doing that here, but make sure to try to get document.referrer and append that to the /free-trial route, as utm_referrer if available. We will also send other utms so make sure those are kept too.

[x] open a pr from this branch to development

[x] make the button that says "Free Trial" in home page header go to /book-a-free-trial

[x] make sure all links to dashboard.nixtla.io go to /book-a-free-trial

[x] install the shadcn blocks mcp for claude in here, the shadcn blocks api key is in the .env file, follow all the steps in https://www.shadcnblocks.com/docs/shadcn-mcp/overview

[x] run-hubspot-sync — fix axios override error

[x] a few urls from assets seem blocked by csp in the mintlify deployment — fix CSP for /docs

[x] remove the "preview access" screen for both dashboard and admin pages

---

## Completed: Dashboard links → book-a-free-trial with UTM params

**Commit message:** `feat: redirect all dashboard.nixtla.io links to /book-a-free-trial with utm params`

**Description:**

- Changed `links.dashboard` in `src/lib/links.ts` from `https://dashboard.nixtla.io` to `/book-a-free-trial?utm_source=nixtla.io`
- Added `getDashboardLink(pathname)` helper that appends `utm_campaign=<encoded-pathname>`
- Created `src/hooks/useDashboardLink.ts` — client hook using `usePathname()` to build the full UTM URL dynamically per page
- Updated all components using `links.dashboard` or hardcoded `dashboard.nixtla.io`:
  - `Navbar.tsx`, `Header2.tsx`, `EcosystemHero.tsx`, `sales/CTA.js` — already client components
  - `home/CTA.js`, `CTAFooter.js` — added `"use client"` directive
- Updated `src/__tests__/lib/links.test.ts` with new expectations and `getDashboardLink` tests (4/4 pass)

---

## Completed: Free Trial Updates

**Commit message:** `feat: add free trial page and redirect route`

**PR:** https://github.com/Nixtla/web/pull/291

**Description:**

- Created `free-trial-updates` branch from `development`
- Added `/book-a-free-trial` route with new HubSpot form builder embed (form ID: `6949295d-ac5c-44d9-8cf6-cad9f8aa4be0`)
- Created `useHubSpotNewForm` hook for new editor embed method (separate from legacy `useHubSpotForm`)
- Added `.hsfc-*` CSS styles for new form builder with light/dark mode support
- Legacy forms (`/book-a-call`, waitlist, newsletter) remain unchanged
- Added `/free-trial` API route (307 redirect) with configurable target via `FREE_TRIAL_REDIRECT_URL` env var
- All query parameters preserved through redirect
- `document.referrer` captured on `/book-a-free-trial` page and sent to analytics as `utm_referrer`
- Added `freeTrial: "/free-trial"` to `src/lib/links.ts`
- Added `/book-a-free-trial` to sitemap
- 9 new tests passing, build succeeds

---

## Completed: Install shadcn blocks MCP for Claude

**Commit message:** `feat: add shadcn blocks MCP server and update CLAUDE.md`

**Description:**

- Added `shadcn` MCP server to `.mcp.json` (uses `npx shadcn@latest mcp`)
- `@shadcnblocks` registry was already configured in `components.json` with pro access via `SHADCNBLOCKS_API_KEY`
- Added `SHADCNBLOCKS_API_KEY` to `.env.example`
- Updated `CLAUDE.md` Development Notes to instruct Claude to use shadcn blocks when building new pages/sections before building from scratch

---

## Completed — 2026-03-04

### `fix: resolve todo items — axios version, docs CSP, preview gate removal`

**Changes:**

1. **Fix hubspot-sync workflow axios error** — Bumped root `axios` from `^1.11.0` to `^1.13.6` to match transitive dependency requirements from `@slack/web-api` in the slackbot workspace package.

2. **Fix CSP for /docs (Mintlify) routes** — Added a separate, relaxed CSP header rule for `/docs/:path*` that allows Mintlify CDN/analytics domains (`mintcdn.com`, `ph.mintlify.com`, `d3gk2c5xim1je2.cloudfront.net`). The main site CSP remains strict and unchanged.

3. **Remove preview access gate for dashboard and admin** — Removed `/dashboard` and `/admin` from `PREVIEW_ROUTES` in `proxy.ts`. Only `/documentation` remains gated. Updated all related unit tests (`middleware.test.ts`, `auth-bypass.test.ts`) and e2e tests (`cookie-flags.spec.ts`, `admin-protection.spec.ts`) accordingly.
