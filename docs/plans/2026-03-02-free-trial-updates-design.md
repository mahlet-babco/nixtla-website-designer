# Free Trial Updates — Design Document

**Date:** 2026-03-02
**Branch:** `free-trial-updates` (from `development`)

## Overview

Add a new `/book-a-free-trial` page with a HubSpot new-editor form, a `/free-trial` API redirect route, and referrer/UTM tracking.

## Components

### 1. `/book-a-free-trial` Route

Copy of `/book-a-call` with these changes:

- **page.tsx**: Updated metadata (title: "Book a Free Trial", canonical URL, structured data)
- **Client.tsx**: New HubSpot form embed using new editor method, updated SectionHeader text
- **styles.ts**: New CSS targeting `.hsfc-*` classes from the new HubSpot form builder

### 2. New HubSpot Form Embed

The new editor uses a fundamentally different embed method:

```mermaid
graph LR
    A[Legacy: embed/v2.js] -->|hbspt.forms.create| B[DOM injection]
    C[New: embed/portalId.js] -->|hs-form-frame div| D[Component render]
```

**Legacy embed (existing, unchanged):**
```html
<script src="//js.hsforms.net/forms/embed/v2.js"></script>
<script>hbspt.forms.create({ portalId, formId, region, target })</script>
```

**New embed (for free trial):**
```html
<script defer src="https://js.hsforms.net/forms/embed/45906594.js"></script>
<div class="hs-form-frame" data-region="na1" data-form-id="6949295d-ac5c-44d9-8cf6-cad9f8aa4be0" data-portal-id="45906594"></div>
```

**New CSS classes to style:**
- `.hsfc-Form` — form root
- `.hsfc-Step` — form steps
- `.hsfc-Row` — layout rows
- `.hsfc-TextField` — text input wrappers
- `.hsfc-Button` — submit button
- `.hsfc-NavigationRow` — navigation area

### 3. `/free-trial` API Route

```
GET /free-trial?utm_source=docs&utm_medium=banner
  → 307 Redirect → /book-a-free-trial?utm_source=docs&utm_medium=banner
```

- Reads target from `FREE_TRIAL_REDIRECT_URL` env var (default: `/book-a-free-trial`)
- Preserves all query parameters
- Uses 307 (temporary) so destination can change

### 4. Referrer Capture

- On `/book-a-free-trial` client component, read `document.referrer`
- If available and no `utm_referrer` already in URL, append to analytics context
- All UTM params from the redirect are preserved by the API route

### 5. Links Update

Update `src/lib/links.ts` to add `freeTrial: "/free-trial"` for future use.

## Files Changed

| File | Action |
|------|--------|
| `src/app/book-a-free-trial/page.tsx` | **New** — server component with metadata |
| `src/app/book-a-free-trial/Client.tsx` | **New** — client component with new form embed |
| `src/app/book-a-free-trial/styles.ts` | **New** — CSS for new HubSpot form builder |
| `src/hooks/useHubSpotNewForm.ts` | **New** — hook for new editor embed method |
| `src/app/free-trial/route.ts` | **New** — API redirect route |
| `src/lib/links.ts` | **Modified** — add freeTrial link |
| `src/app/sitemap.ts` | **Modified** — add new routes |

## What Stays Unchanged

- `/book-a-call` route and all its files
- `useHubSpotForm` hook (legacy embed)
- Legacy form styles in `globals.css` and `styles.ts`
- All other HubSpot forms (waitlist, newsletter, etc.)
