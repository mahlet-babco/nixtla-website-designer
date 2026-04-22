# Design: CSP Fixes + Full Analytics Instrumentation

**Date:** 2026-03-03
**Branch:** free-trial-updates
**Status:** Approved

---

## Problem Statement

1. **CSP violations** are blocking GA4 data collection, HubSpot form frames, and blob web workers used by Next.js/Vercel internals.
2. **Analytics coverage gaps**: clicks, carousels, 404s, and runtime errors are not tracked. Only page views and a handful of manual `track()` calls exist.

---

## Part 1: CSP Fixes

### Diagnosed Issues

| Error | Missing Directive | Fix |
|---|---|---|
| GA4 `collect` endpoint blocked | `connect-src` missing `analytics.google.com` + `www.google-analytics.com` | Add both |
| HubSpot iframe blocked | `frame-src` only has `'self'` | Add `https://forms.hsforms.com` |
| Blob worker blocked | `worker-src` not set; falls back to `script-src` which lacks `blob:` | Add `worker-src blob: 'self'` |
| HubSpot secondary script blocked | `script-src` missing `https://f.hsforms.com` | Add it |

### Updated CSP Directives (delta)

```
script-src  ... + https://f.hsforms.com
connect-src ... + https://analytics.google.com https://www.google-analytics.com
frame-src   'self' https://forms.hsforms.com https://js.hsforms.net
worker-src  blob: 'self'   ← new directive
```

The full CSP string in `next.config.mjs` `headers()` will be updated in place.

---

## Part 2: Analytics Instrumentation

### Architecture

```mermaid
graph TD
    User[User interaction] --> GT[GlobalClickTracker]
    GT -->|reads data-track-event| Track[track()]
    PVT[PageViewTracker] -->|pathname change| Track
    ERR[error.tsx] -->|runtime error| Track
    NF[not-found.tsx] -->|404 view| Track
    CAR[Carousel] -->|slide change| Track
    Track --> GTM[GTM dataLayer → GA4]
    Track --> PL[Plausible]
    Track --> SB[Supabase logs]
```

### New Components

#### `GlobalClickTracker` (`src/components/GlobalClickTracker.tsx`)
- Client component, mounts a single `document` click listener
- Uses `e.target.closest('[data-track-event]')` to find decorated elements
- Extracts all `data-track-*` attributes as event properties
- Calls `track({ event, properties })` — never blocks or throws
- Unmounts listener on cleanup
- Mounted once in `layout.tsx` alongside `PageViewTracker`

#### `src/app/error.tsx` (new — global error boundary)
- `"use client"` error boundary required by Next.js App Router
- On mount, fires `track({ event: "runtime_error", properties: { message, path } })`
- Shows a generic "Something went wrong" UI with a retry button

#### `src/app/not-found.tsx` (update)
- Currently a server component with no tracking
- Convert to fire `page_not_found` on the client side by adding a small client component `NotFoundTracker` (renders null, fires track on mount)

### `data-track-*` Convention

All interactive elements that should be tracked get these HTML attributes:

```html
data-track-event="<event_name>"     <!-- required: maps to WellKnownEvent -->
data-track-label="<human_label>"    <!-- what was clicked -->
data-track-section="<page_section>" <!-- where on the page -->
data-track-href="<destination>"     <!-- for links -->
```

The `GlobalClickTracker` strips the `data-track-` prefix and passes the rest as `properties`.

### Elements to Instrument

| Component | Event | Label |
|---|---|---|
| Navbar "Free Trial" button (desktop) | `cta_click` | `nav_free_trial_desktop` |
| Navbar "Free Trial" button (mobile) | `cta_click` | `nav_free_trial_mobile` |
| Navbar logo | `nav_link_clicked` | `logo` |
| Navbar mobile menu toggle | `nav_mobile_menu_toggled` | `open`/`close` |
| Announcement bar "waitlist" | `waitlist_opened` | `announcement_bar` |
| Footer nav links | `footer_link_clicked` | `<link_label>` |
| Footer award badges | `external_link_clicked` | `<award_name>` |
| Home hero CTA (dashboard) | `cta_click` | `hero_free_trial` |
| Home CTA section | Already tracked via `onClick` in `CTA.js` (keep as-is) |
| Pricing CTA buttons | `cta_click` | `pricing_<plan>` |
| Blog post cards | `blog_post_clicked` | `<slug>` |
| Success story cards | `success_story_clicked` | `<slug>` |
| Industry cards | `industry_card_clicked` | `<industry>` |
| Carousel prev/next | `carousel_navigated` | `prev`/`next` + slide index |
| Book-a-free-trial CTA | `call_booked` | `free_trial_form` |
| Book-a-call CTA | `cta_click` | `book_a_call` |
| Waitlist submit | Already tracked — keep |

### Carousel Slide Tracking

`carousel.jsx` `CarouselPrevious` and `CarouselNext` already have `onClick`. Rather than modifying the base carousel component (which is a UI primitive), **we instrument the carousel buttons with `data-track-*` attributes** at the usage sites (e.g., `Testimonials.js`, `SuccessStories.tsx`, `Logos.tsx`). This keeps the primitive clean.

### Tests

New test files:

1. **`src/__tests__/lib/analytics.test.ts`** — unit tests for `track()`, `identify()`, `resetIdentity()`, identity persistence across reloads
2. **`src/__tests__/components/global-click-tracker.test.tsx`** — mounts the tracker, simulates clicks with/without `data-track-event`, verifies `track()` is called correctly
3. **`src/__tests__/security/csp-headers.test.ts`** — verifies all required domains are present in the CSP string from `next.config.mjs` (regression test so new integrations don't silently break CSP)
4. **`src/__tests__/analytics-coverage.test.ts`** — scans key component source files for interactive elements (`<button`, `<Link`, `<a`) and asserts `data-track-event` is present; acts as a lint rule enforcing the convention

### CLAUDE.md Addition

A section will be added under "Integration Services" documenting:
- The `data-track-*` attribute convention
- Which `WellKnownEvent` names are available
- Rule: every new `<button>`, `<Link>`, or `<a>` in a non-UI-primitive component must have `data-track-event`
- The analytics coverage test as the enforcement mechanism

---

## Implementation Order

1. Fix CSP in `next.config.mjs`
2. Create `GlobalClickTracker` component
3. Mount `GlobalClickTracker` in `layout.tsx`
4. Create `src/app/error.tsx`
5. Add `NotFoundTracker` to `not-found.tsx`
6. Add `data-track-*` attributes to Navbar
7. Add `data-track-*` attributes to Footer
8. Add `data-track-*` attributes to home sections (Header2, Pricing, blog cards, success story cards, industry cards)
9. Add `data-track-*` attributes to book-a-free-trial and book-a-call pages
10. Write tests (analytics unit, GlobalClickTracker, CSP headers, coverage)
11. Update CLAUDE.md

---

## Out of Scope

- GA4 Enhanced Measurement configuration (done in GTM UI, no code)
- HubSpot form submission events (HubSpot fires these natively; no duplication needed)
- Plausible pageview script (already loaded, Plausible auto-tracks pageviews server-side)
