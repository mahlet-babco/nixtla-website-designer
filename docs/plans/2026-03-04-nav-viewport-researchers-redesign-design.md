# Nav Viewport Mode + Researchers Page Redesign

**Date:** 2026-03-04
**Branch:** development

## Summary

Three changes on the development branch:

1. **Increase nav hover contrast** — switch from `bg-secondary` to `bg-accent` for higher visibility
2. **Enable Radix NavigationMenu Viewport mode** — switch from `viewport={false}` (inline) to viewport-based rendering with smooth width/height transitions and directional slide animations
3. **Redesign /researchers-and-students** — reuse home page visual patterns (hero eyebrow style, AwardBadge laurel wreaths for steps)

## 1. Navigation Hover Contrast

### Current State
- Hover uses `hover:bg-secondary` (#eae9e6) against `bg-background` (#f6f4f0) — subtle
- Same issue for focus states and `data-[state=open]` states

### Change
- Replace all `bg-secondary` hover/focus/active states in `navigation-menu.jsx` with `bg-accent` (#bfd1ff)
- Affects: `navigationMenuTriggerStyle` CVA string and `NavigationMenuLink` className

### Files
- `src/components/ui/navigation-menu.jsx`

## 2. NavigationMenu Viewport Mode

### Current State
- `navigationMenu.tsx` renders `<NavigationMenu viewport={false}>`
- Dropdowns render inline with backdrop-blur styling
- Content panels have slide animations via `data-[motion^=...]` but viewport transitions are disabled

### Changes

#### `src/components/layout/navigationMenu/navigationMenu.tsx`
- Remove `viewport={false}` prop (defaults to `true`)

#### `src/components/ui/navigation-menu.jsx`

**NavigationMenuContent:**
- Remove all `group-data-[viewport=false]` classes (no longer needed)
- Keep and enhance `data-[motion^=...]` directional animations for content sliding

**NavigationMenuViewport:**
- Add `transition-[width,height]` with `duration-300 ease` for smooth resize between panels
- Position: `absolute top-full left-0` with appropriate z-index

**navigationMenuTriggerStyle:**
- Update hover/focus colors to `bg-accent`

### Animation Behavior
```
User hovers "Use Cases" → viewport appears, content fades in
User moves to "Developers" → viewport smoothly resizes width/height, content slides right-to-left
User moves to "Resources" → viewport resizes again, content slides right-to-left
User leaves menu → viewport fades out
```

### Files
- `src/components/ui/navigation-menu.jsx`
- `src/components/layout/navigationMenu/navigationMenu.tsx`

## 3. Researchers & Students Page Redesign

### Current State
Page has 4 sections:
1. Hero — custom eyebrow, h1, description, mailto CTA
2. How It Works — icon circles in grid with step numbers
3. What's Included — checklist card with accent callout
4. Bottom CTA — bg-background-2, mailto button

### Changes

#### Hero Section
- Use `eyebrow` class (not `eyebrow-sm`) matching SalesHero's downloads/stars bar
- Keep same h1 with `pt-8 lg:pt-10` spacing pattern from SalesHero
- Description + CTA below

#### "How It Works" → AwardBadge Laurels
- Replace icon-circle cards with `AwardBadge` component from `src/components/laurel-wreath-award/AwardBadge.tsx`
- Each step shows its Lucide icon (Mail, Clock, Zap) inside the laurel wreath where logos normally go
- Title = step name, subtitle = step description summary
- Grid: `grid-cols-1 md:grid-cols-3` (vs 4 for awards)
- Page becomes client component since AwardBadge is "use client"

#### What's Included
- Keep current design (already follows design system)

#### Bottom CTA
- Keep current design

### Files
- `src/app/researchers-and-students/page.tsx`

## Architecture Impact
- No new components created
- Reuses existing `AwardBadge` component
- Navigation menu wrapper (`navigation-menu.jsx`) updated but API unchanged
- No new dependencies
