# Coding Conventions

> Quick-reference card for the Nixtla web codebase. For full context, see [CLAUDE.md](../CLAUDE.md) and [DESIGN_SYSTEM.md](../src/DESIGN_SYSTEM.md).

---

## General Rules

| Convention | Rule | Example |
|------------|------|---------|
| Package manager | **Bun only** -- never npm or yarn | `bun install`, `bun run dev` |
| Language | TypeScript strict mode | No `any`, no `@ts-ignore` |
| File naming | kebab-case | `section-header.tsx`, `use-mobile.ts` |
| Imports | Path aliases | `@/shared/lib/utils`, `@/modules/home/logos` |
| Components | Server Components by default | Add `"use client"` only when needed |
| Exports | Named exports preferred | `export function SalesHero()` |
| Data | Static arrays in `src/shared/data/` | Not inline in components |

---

## TypeScript

| Rule | Do | Don't |
|------|----|-------|
| No `any` | `data: UserProfile` | `data: any` |
| Shared types | `src/shared/types/index.ts` | Inline type definitions in components |
| Supabase types | `src/shared/lib/supabase/types.ts` (generated) | Manual DB type definitions |
| Strict null checks | `user?.name ?? "Anonymous"` | `user.name` without null check |
| Enums | Use `as const` objects | TypeScript `enum` keyword |

---

## Component Patterns

### Three-Layer Architecture

```
src/app/          -- Route definitions only (thin pages)
src/modules/      -- Feature-scoped components + data
src/shared/       -- Cross-cutting utilities, hooks, types
src/components/ui/ -- shadcn/ui primitives (no business logic)
```

### Compound Components

Always use these before writing custom markup:

```tsx
import { SectionHeader } from "@/shared/components/section-header";
import { ContentCard } from "@/shared/components/content-card";
import { SectionWrapper } from "@/shared/components/section-wrapper";

<SectionWrapper>
  <SectionHeader
    eyebrow="Features"
    title="Enterprise Engine"
    description="Built for scale."
  />
  <ContentCard>
    <ContentCard.Media>...</ContentCard.Media>
    <ContentCard.Body>
      <ContentCard.Title>Fast</ContentCard.Title>
      <ContentCard.Description>Sub-second forecasts.</ContentCard.Description>
    </ContentCard.Body>
  </ContentCard>
</SectionWrapper>
```

### When to Use What

| Need | Use |
|------|-----|
| Basic UI primitive | `src/components/ui/` (shadcn/ui) |
| Marketing section | `@shadcnblocks` block, adapted to design system |
| Feature component | `src/modules/<feature>/` |
| Reusable layout pattern | `src/shared/components/` |
| Custom hook | `src/shared/hooks/` |

---

## Styling

### CSS Rules

| Rule | Do | Don't |
|------|----|-------|
| Semantic tokens | `text-success`, `bg-surface` | `text-green-600`, `bg-white` |
| Conditional classes | `cn("base", condition && "extra")` | Ternary in className string |
| Dark mode | Use CSS variables (`bg-background`) | `dark:bg-zinc-900` hardcoded |
| Corners | Sharp corners on all containers | `rounded-lg`, `rounded-md` on cards |
| Spacing | Follow existing section patterns | Arbitrary values |
| Fonts | `font-sans`, `font-supply`, `font-dot-gothic` | External fonts or `font-inter` |

### Semantic Color Reference

| Token | Purpose |
|-------|---------|
| `bg-background` | Primary page background |
| `bg-background-2` | Secondary background |
| `bg-surface` | Card/panel surface |
| `text-foreground` | Primary text |
| `text-muted-foreground` | Secondary text |
| `text-success` | Success states (green) |
| `text-error` | Error states (red) |
| `text-warning` | Warning states (yellow) |
| `border-border` | Default border color |
| `bg-brand` | Brand accent background |
| `text-brand` | Brand accent text |

### When Raw Tailwind Colors Are OK

- Terminal/code simulations (`NixtlaTerminal`)
- Data visualization and charts
- Third-party brand colors (Google OAuth, language icons)
- Status badges with specific severity colors

---

## Testing

| Convention | Rule |
|------------|------|
| Methodology | **TDD** -- write tests before features |
| Coverage target | **90% minimum** (statements, branches, functions, lines) |
| Unit tests | Vitest + @testing-library/react |
| E2E tests | Playwright |
| Run specific test | `bunx vitest run src/__tests__/path.test.ts` |
| Watch mode | `bun run test:watch` |

### Quality Enforcement Tests

| Test File | What It Checks |
|-----------|---------------|
| `theme-consistency.test.ts` | No raw Tailwind colors in components |
| `analytics-coverage.test.ts` | `data-track-*` attributes on buttons/links |

---

## Analytics

Every interactive element (button, link) outside `src/components/ui/` must have tracking attributes:

```html
<button
  data-track-event="cta_click"
  data-track-label="hero_get_started"
  data-track-section="hero"
>
  Get Started
</button>
```

| Attribute | Required | Purpose |
|-----------|----------|---------|
| `data-track-event` | Yes | Event name from `WellKnownEvent` |
| `data-track-label` | No | Human-readable label |
| `data-track-section` | No | Page section identifier |
| `data-track-href` | No | Destination URL |

---

## Git & PRs

| Convention | Rule |
|------------|------|
| Commit messages | Conventional commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:` |
| Branch naming | `feature/`, `fix/`, `cleanup/`, `docs/` prefixes |
| PRs with visual changes | Must include before/after screenshots |
| CI | All tests must pass before merge |
| Package manager in CI | Bun only |

---

## Security

| Rule | Details |
|------|---------|
| API keys | `nixak-` prefix + 80 hex chars |
| Auth tokens | Bearer token from Authorization header |
| Admin access | `@nixtla.io` email domain required |
| Input validation | All user input via `src/shared/lib/validation.ts` |
| Service role | Server-only, never exposed to browser |
| CRON_SECRET | Required for all scheduled endpoints |
| Secrets | Never commit `.env` files |

---

## File Organization Checklist

When adding a new feature:

1. Route definition goes in `src/app/<route>/page.tsx`
2. Feature components go in `src/modules/<feature>/`
3. Shared utilities go in `src/shared/lib/`
4. Custom hooks go in `src/shared/hooks/`
5. Types go in `src/shared/types/`
6. Static data arrays go in `src/shared/data/`
7. Tests go in `src/__tests__/` (unit) or `e2e/` (E2E)
8. Update `architecture.md` if the change affects structure
