# Cookie Consent Banner — Design

**Date:** 2026-03-10
**Status:** Approved

## Goal

Add a GDPR-compliant cookie consent banner that blocks non-essential analytics scripts (GTM/GA4/HubSpot) until the user explicitly consents. Shown once per visitor until they make a choice.

## Architecture

```mermaid
graph TD
    A[Layout] --> B[CookieConsentProvider]
    B --> C{hasConsented?}
    C -->|true| D[GoogleTagManager]
    C -->|false| E[Scripts blocked]
    B --> F[CookieBanner]
    F -->|Accept clicked| G[Set localStorage + load GTM]
    F -->|Decline clicked| H[Set localStorage + hide banner]
    I[Footer] --> J[Cookie Settings link resets consent]
```

## Components

### `CookieConsentProvider` (client component)
- Context providing `{ consent, accept, decline, reset }`
- Reads/writes `cookie_consent` key in `localStorage`
- Values: `"accepted"` | `"declined"` | `null` (no choice yet)

### `CookieBanner` (client component)
- Fixed bottom, full-width, z-50, `bg-background border-t border-border`
- Only renders when `consent === null`
- Text: "We use cookies to analyze site usage and improve your experience."
- Privacy policy link
- Two buttons: Decline (outline) | Accept (default)

### `ConditionalGTM` (client component)
- Renders `<GoogleTagManager gtmId="GTM-TBJ64S3X" />` only when `consent === "accepted"`

### Footer change
- Add "Cookie Settings" text button that calls `reset()` from context

## Script blocking strategy

| Service | Consent needed | Reason |
|---------|---------------|--------|
| Plausible | No | Cookieless, GDPR-compliant |
| Vercel Analytics | No | Cookieless, privacy-first |
| Vercel SpeedInsights | No | Performance only, no PII |
| GTM + GA4 | Yes | Sets cookies, tracks users |
| HubSpot (via GTM) | Yes | Marketing cookies |

## Layout changes

Current:
```tsx
<GoogleTagManager gtmId="GTM-TBJ64S3X" />
```

After:
```tsx
<CookieConsentProvider>
  <ConditionalGTM />
  <CookieBanner />
  ...rest of layout...
</CookieConsentProvider>
```

## localStorage key

`cookie_consent` — values: `"accepted"`, `"declined"`, or absent (null).
