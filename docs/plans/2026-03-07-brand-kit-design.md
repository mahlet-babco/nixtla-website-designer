# Brand Kit Page — Design Document

**Date:** 2026-03-07
**Route:** `/brand-kit`
**Audience:** External partners/press + internal team reference

## Overview

A single-page brand resource center where visitors can preview and download Nixtla brand assets (logos, fonts, colors, backgrounds) and reference the design system (typography scale, spacing, layout rules).

## Architecture

```mermaid
graph TD
    A["/brand-kit page.tsx (Server Component)"] --> B[BrandKitHero]
    A --> C[BrandKitNav - Client]
    A --> D[LogosSection - Client]
    A --> E[TypographySection]
    A --> F[ColorsSection - Client]
    A --> G[SpacingSection]
    A --> H[BackgroundsSection - Client]

    D --> D1[Logo preview cards with download]
    F --> F1[Color swatches with click-to-copy]
    H --> H1[Background thumbnail grid with download]
    C --> C1[Sticky horizontal nav with anchor links]
```

## Sections

### 1. Hero
- **Pattern:** SalesHero-style (left-aligned, eyebrow + h1)
- **Eyebrow:** `BRAND RESOURCES`
- **Heading:** `Brand <span class="font-dot-gothic">Kit</span>`
- **Subheading:** Brief intro text
- **CTA:** "Download All Logos" button (ZIP via JSZip)

### 2. Sticky Section Nav
- **Client component** — horizontal bar below navbar
- Anchor links: Logos | Typography | Colors | Spacing | Backgrounds
- Highlights active section via IntersectionObserver
- Supply font, uppercase, matching eyebrow-sm styling

### 3. Logos
- **Layout:** 2x2 full-bleed grid (md:grid-cols-2)
- **Cells:**
  - Full wordmark black — light bg
  - Full wordmark white — dark bg
  - Icon black — light bg
  - Icon white — dark bg
- Each cell: centered logo, label, SVG download button
- Below grid: usage guidelines (min size, clear space, don't distort)

### 4. Typography
- **Layout:** 3-column full-bleed grid (Stats pattern)
- Columns: NeueMontreal | Supply | DotGothic16
- Each shows: specimen (Aa + pangram), weights, usage description
- Below: heading scale showcase — live h1–h5 with annotated sizes

### 5. Colors
- **Layout:** Two subsections (Light Theme / Dark Theme)
- 4-column grid of color swatches
- Each swatch: colored square, CSS variable name, hex value, click-to-copy
- Groups: Primary, Accent, Semantic (success/error/warning), Chart colors

### 6. Spacing & Layout
- Section padding values at breakpoints (visual table)
- Inner padding system
- Design rules: no rounded corners, border-only, sharp edges
- Grid pattern examples

### 7. Backgrounds
- 3-column thumbnail grid (responsive)
- Categories: General, Chat/Terminal, Carousel, Use Cases
- Each: image preview, filename, download button

## File Structure

```
src/app/brand-kit/
  page.tsx                    # Server component, composes sections

src/components/brand-kit/
  BrandKitHero.tsx           # Hero section
  BrandKitNav.tsx            # Sticky section nav (client)
  LogosSection.tsx           # Logo grid + downloads (client)
  TypographySection.tsx      # Font specimens + heading scale
  ColorsSection.tsx          # Color swatches + copy (client)
  SpacingSection.tsx         # Spacing system reference
  BackgroundsSection.tsx     # Background thumbnails + downloads (client)
```

## Technical Decisions

- **ZIP download:** Client-side via JSZip (already available or lightweight add)
- **Click-to-copy:** `navigator.clipboard.writeText()` with toast feedback
- **IntersectionObserver:** For sticky nav active state
- **No new dependencies** besides JSZip (if not already present)
- **Analytics:** `data-track-event="asset_download"` on all download buttons
- **Not in main nav** — utility page, accessed via direct URL or footer link

## Design System Compliance

- Uses existing semantic color tokens
- No rounded corners
- Supply font for eyebrow/buttons (automatic via global CSS)
- NeueMontreal for headings/body
- Full-bleed grid pattern from Stats.tsx
- Border-only card style
- `inner-padding` for responsive gutters
- `data-track-*` attributes on all interactive elements
