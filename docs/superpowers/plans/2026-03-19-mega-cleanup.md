# Mega Cleanup: Codebase Reorganization & Standards Enforcement

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize the entire Nixtla web codebase into a maintainable, standardized structure with zero visual regressions, self-contained skills, and automated quality enforcement.

**Architecture:** Migrate from flat `src/components/` to `src/shared/` (reusable primitives) + `src/modules/` (feature sections) + route groups `()` in `src/app/`. Centralize types, standardize casing to kebab-case files with PascalCase exports, convert all .js/.jsx to .tsx, and create compound component abstractions. Add automated quality linting (nixtla-standards) alongside react-doctor in CI.

**Tech Stack:** Next.js 16, TypeScript strict, TailwindCSS v4, shadcn/ui, Vitest, Playwright, Bun

---

## Phase Overview

| Phase | Name | Tasks | Description |
|-------|------|-------|-------------|
| 0 | Security & Config Fixes | 1-2 | Fix hardcoded API keys, build config issues |
| 1 | Baseline & Snapshots | 3-4 | Capture react-doctor score, visual snapshots, test baseline |
| 2 | Dead Code Removal | 5 | Remove unused files, consolidate duplicates |
| 3 | File Structure Reorganization | 6-10 | Route groups, shared/modules split, type centralization |
| 4 | Casing & Extension Standardization | 11-12 | kebab-case files, .js→.tsx conversion |
| 5 | CSS & Design System Cleanup | 13-14 | Semantic tokens, utility classes, globals.css cleanup |
| 6 | Compound Components | 15-17 | SectionHeader, ContentCard, standardized patterns |
| 7 | Quality Tooling | 18-20 | nixtla-standards linter, react-doctor in CI, test updates |
| 8 | Skills (Self-Contained) | 21-23 | Inline skills, new component-creation skill |
| 9 | Documentation & Final Validation | 24-26 | DESIGN_SYSTEM.md, architecture.md, final checks |

---

## Phase 0: Security & Config Fixes

### Task 1: Fix Hardcoded API Keys in components.json

**CRITICAL SECURITY FIX** - API keys for shadcnblocks, kokonutui-pro, and cult-ui-pro are committed in plaintext.

**Files:**
- Modify: `components.json`
- Modify: `.env.example`
- Modify: `.gitignore` (verify `.env*.local` is listed)

- [ ] **Step 1: Move API keys to environment variables**

Replace hardcoded `Authorization` and `X-API-Key` headers in `components.json` registries with `process.env.*` references. Note: shadcn CLI reads these at install-time, so document the required env vars in `.env.example`.

- [ ] **Step 2: Update .env.example with placeholders**

Add `SHADCNBLOCKS_API_KEY=`, `KOKONUTUI_PRO_API_KEY=`, `CULT_UI_PRO_API_KEY=` placeholders.

- [ ] **Step 3: Verify .gitignore covers .env files**

- [ ] **Step 4: Commit**

```bash
git add components.json .env.example .gitignore
git commit -m "fix(security): remove hardcoded API keys from components.json"
```

### Task 2: Build Config Improvements

**Files:**
- Modify: `next.config.mjs` (add missing optimizePackageImports)
- Modify: `tsconfig.json` (update target to ES2020)
- Modify: `eslint.config.mjs` (add security rules)
- Modify: `package.json` (fix eslint-config-next version mismatch, add explicit typescript)

- [ ] **Step 1: Update tsconfig.json target from ES2017 to ES2020**

- [ ] **Step 2: Add security ESLint rules**

Add `no-eval`, `no-implied-eval`, `no-new-func`, `no-script-url` as errors.

- [ ] **Step 3: Bump eslint-config-next to match Next.js version**

- [ ] **Step 4: Add missing optimizePackageImports entries**

Add `@radix-ui/react-popover`, `@radix-ui/react-menubar` if used.

- [ ] **Step 5: Clean up globals.css Spanish TODO comments**

Remove `/* Revisar si es necesario */` comments, audit each marked variable — keep if used, remove if not.

- [ ] **Step 6: Run build to verify no regressions**

```bash
bun run build
```

- [ ] **Step 7: Commit**

```bash
git commit -m "chore: improve build config, add security lint rules, clean CSS vars"
```

---

## Phase 1: Baseline & Snapshots

### Task 3: Capture Pre-Cleanup Metrics

**Files:**
- Create: `docs/cleanup-baseline.md`

- [ ] **Step 1: Run react-doctor and save score**

```bash
npx -y react-doctor@latest . --verbose 2>&1 | tee /tmp/react-doctor-before.txt
```

- [ ] **Step 2: Count files by extension**

```bash
find src -name "*.js" | wc -l    # JS files
find src -name "*.jsx" | wc -l   # JSX files
find src -name "*.ts" | wc -l    # TS files
find src -name "*.tsx" | wc -l   # TSX files
find src -type f | wc -l         # Total files
wc -l $(find src -type f -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx") | tail -1  # Total lines
```

- [ ] **Step 3: Run existing tests to verify green baseline**

```bash
bun run test:vitest
bunx playwright test
```

- [ ] **Step 4: Document baseline in cleanup-baseline.md**

Include: react-doctor score, file counts, line counts, test results, known issues.

- [ ] **Step 5: Commit baseline doc**

### Task 4: Capture Visual Snapshots (Playwright)

**Files:**
- Create: `e2e/visual-regression/snapshots.spec.ts`

- [ ] **Step 1: Write Playwright visual snapshot tests**

Create tests that screenshot every major page: `/`, `/blog`, `/company`, `/ecosystem`, `/industries/energy`, `/industries/financial-markets`, `/industries/supply-chain`, `/success-stories/*`, `/ambassadors`, `/genai`, `/researchers-and-students`, `/brand-kit`, `/pricing` (if exists), `/documentation/nixtla`.

Use `expect(page).toHaveScreenshot()` with `maxDiffPixelRatio: 0.01` tolerance.

- [ ] **Step 2: Generate baseline screenshots**

```bash
bunx playwright test e2e/visual-regression/ --update-snapshots
```

- [ ] **Step 3: Verify snapshots match by re-running**

```bash
bunx playwright test e2e/visual-regression/
```

- [ ] **Step 4: Commit**

```bash
git commit -m "test: add visual regression snapshots for pre-cleanup baseline"
```

---

## Phase 2: Dead Code Removal

### Task 5: Remove Dead Code & Consolidate Duplicates

**Files to DELETE:**
- `src/components/sales/AnimatedText.tsx` (unused, never imported)
- `src/components/home/CTA.js` (unused, replaced by modern sections)
- `src/components/home/Industries.js` (unused, replaced by /industries/ pages)
- `src/hooks/useHubSpotNewForm.ts` (unused except tests, duplicate of useHubSpotForm)
- `src/__tests__/hooks/useHubSpotNewForm.test.ts` (tests for dead hook)

**Files to CONSOLIDATE:**
- `src/context/` + `src/contexts/` → merge into single `src/context/` directory
  - Move `src/contexts/dashboard-data-context.tsx` → `src/context/dashboard-data-context.tsx`
  - Delete `src/contexts/` directory
  - Update all imports

**Files to CLEAN:**
- `src/components/sales/SalesHero.tsx` — remove ~30 lines of commented-out JSX (lines 64-91)

- [ ] **Step 1: Delete dead files**
- [ ] **Step 2: Consolidate context directories**
- [ ] **Step 3: Update all imports referencing moved files**
- [ ] **Step 4: Remove commented-out code in SalesHero.tsx**
- [ ] **Step 5: Run tests to verify nothing breaks**

```bash
bun run test:vitest
bun run build
```

- [ ] **Step 6: Commit**

```bash
git commit -m "refactor: remove dead code, consolidate context directories"
```

---

## Phase 3: File Structure Reorganization

### Task 6: Create Route Groups in src/app/

Reorganize routes into logical groups using Next.js `()` convention. This does NOT change URLs.

**Structure:**
```
src/app/
├── (marketing)/           # Public marketing pages
│   ├── blog/
│   ├── company/
│   ├── industries/
│   ├── success-stories/
│   ├── ambassadors/
│   ├── brand-kit/
│   ├── brand-kit-waitlist/
│   ├── ecosystem/
│   ├── genai/
│   ├── genai-waitlist/
│   ├── researchers-and-students/
│   ├── book-a-call/
│   ├── book-a-free-trial/
│   ├── free-trial/
│   ├── timegpt-2-waitlist/
│   ├── documentation/
│   └── page.tsx           # Homepage
│
├── (dashboard)/           # Auth-protected user pages
│   └── dashboard/
│       ├── page.tsx
│       ├── api-keys/
│       ├── forecast-chat/
│       ├── model-comparison/
│       ├── pricing-billing/
│       ├── status/
│       ├── stories/
│       ├── team/
│       └── users/
│
├── (admin)/               # Admin-only pages
│   └── admin/
│
├── api/                   # API routes (no grouping needed)
├── layout.tsx             # Root layout (shared)
├── not-found.tsx
├── global-error.tsx
└── globals.css
```

- [ ] **Step 1: Create route group directories**
- [ ] **Step 2: Move marketing pages into (marketing)/**
- [ ] **Step 3: Move dashboard into (dashboard)/**
- [ ] **Step 4: Move admin into (admin)/**
- [ ] **Step 5: Verify all URLs still work**

```bash
bun run build
bunx playwright test e2e/pages/
```

- [ ] **Step 6: Commit**

```bash
git commit -m "refactor: organize routes into (marketing), (dashboard), (admin) groups"
```

### Task 7: Create src/shared/ Directory

Move reusable primitives, utilities, and types from `src/components/`, `src/lib/`, `src/hooks/`, `src/utils/`, `src/types/`, `src/context/` into a unified `src/shared/` tree.

**Structure:**
```
src/shared/
├── components/            # Reusable UI components (data-agnostic)
│   ├── section-header.tsx
│   ├── content-card.tsx
│   ├── testimonial-card.tsx
│   ├── feature-tabs.tsx
│   └── ... (extracted from current components)
│
├── context/               # React context providers
│   ├── cookie-consent-context.tsx
│   ├── github-stars-context.tsx
│   └── dashboard-data-context.tsx
│
├── hooks/                 # Custom React hooks
│   ├── use-media-query.ts
│   ├── use-header-offset.ts
│   ├── use-in-view.ts
│   ├── use-mobile.ts
│   ├── use-blog-post.tsx
│   ├── use-hubspot-form.ts
│   ├── use-api-status.ts
│   ├── use-dashboard-data.ts
│   ├── use-dashboard-link.ts
│   └── use-is-nixtla-user.ts
│
├── lib/                   # Core utilities
│   ├── utils.ts           # cn() etc.
│   ├── analytics.ts
│   ├── validation.ts
│   ├── links.ts
│   ├── format.ts
│   ├── admin-auth.ts
│   ├── admin-utils.ts
│   ├── auth-context.tsx
│   ├── preview-token.ts
│   ├── rate-limit.ts
│   ├── timegpt-utils.ts
│   ├── usage-bucketing.ts
│   └── supabase/
│       ├── client.ts
│       ├── server.ts
│       └── queries.ts
│
├── types/                 # Centralized TypeScript types
│   ├── index.ts           # Re-exports
│   ├── api.ts             # API request/response types
│   ├── database.ts        # Supabase table types (moved from lib/supabase/types.ts)
│   ├── domain.ts          # Business domain types (teams, keys, users, etc.)
│   └── ui.ts              # Shared UI prop types (SectionHeaderProps, ContentCardProps, etc.)
│
└── utils/                 # Helper functions
    └── ... (from current src/utils/)
```

- [ ] **Step 1: Create src/shared/ directory structure**
- [ ] **Step 2: Move src/lib/ → src/shared/lib/**
- [ ] **Step 3: Move src/hooks/ → src/shared/hooks/ (with kebab-case rename)**
- [ ] **Step 4: Move src/context/ → src/shared/context/**
- [ ] **Step 5: Move src/utils/ → src/shared/utils/**
- [ ] **Step 6: Move src/types/ → src/shared/types/**
- [ ] **Step 7: Update tsconfig.json path aliases**

Add `@shared/*` → `./src/shared/*` alias alongside existing `@/*`.

- [ ] **Step 8: Update ALL imports across the codebase**

Use find-and-replace for each moved path. Verify with TypeScript compiler.

- [ ] **Step 9: Run tests and build**

```bash
bun run test:vitest && bun run build
```

- [ ] **Step 10: Commit**

```bash
git commit -m "refactor: create src/shared/ with lib, hooks, context, utils, types"
```

### Task 8: Create src/modules/ Directory

Move feature-specific, page-level sections from `src/components/` into `src/modules/`. These are full-width sections with hardcoded data — NOT reusable primitives.

**Structure:**
```
src/modules/
├── home/                  # Homepage sections
│   ├── logos.tsx
│   ├── stats.tsx
│   ├── success-stories.tsx
│   ├── pricing.tsx
│   ├── header2.tsx        # CTA hero (rename later to cta-hero.tsx)
│   ├── awards.tsx
│   └── bento/
│
├── sales/                 # Sales-focused homepage sections
│   ├── sales-hero.tsx
│   ├── models-section/
│   ├── demo-video.tsx
│   ├── enterprise-engine.tsx
│   ├── deployment-options.tsx
│   ├── customer-testimonials.tsx
│   ├── use-cases.tsx
│   ├── trust-and-security.tsx
│   ├── compliance-section.tsx
│   ├── capabilities.tsx
│   └── chat-input/
│
├── blog/                  # Blog-specific components
│   ├── blog-list.tsx
│   ├── table-of-contents.tsx
│   ├── blog-charts/
│   └── ...
│
├── ecosystem/             # Ecosystem page components
│   ├── ecosystem-flow.tsx
│   ├── ecosystem-hero.tsx
│   ├── ecosystem-companies.tsx
│   ├── education-resources/
│   ├── nodes/
│   ├── edges/
│   └── ...
│
├── dashboard/             # Dashboard components
│   ├── auth-gate.tsx
│   ├── login-form.tsx
│   ├── create-key-dialog.tsx
│   ├── usage-chart.tsx
│   ├── sidebar.tsx
│   ├── forecast-chat/
│   └── ...
│
├── admin/                 # Admin panel components
│   ├── admin-api-keys-tab.tsx
│   ├── admin-stripe-tab.tsx
│   ├── rate-limit-form.tsx
│   └── analytics/
│
├── docs/                  # Documentation components
│   ├── docs-layout-client.tsx
│   ├── docs-sidebar.tsx
│   ├── mdx-renderer.tsx
│   └── ...
│
├── layout/                # Layout-level components
│   ├── navbar.tsx
│   ├── footer.tsx
│   ├── navigation-menu/
│   └── mobile-nav.tsx
│
├── industries/            # Industry page components
├── success-stories/       # Success story components
├── ambassadors/           # Ambassador page components
├── brand-kit/             # Brand kit components
├── company/               # Company page components
└── genai/                 # GenAI page components
```

- [ ] **Step 1: Create src/modules/ directory structure**
- [ ] **Step 2: Move components from src/components/home/ → src/modules/home/**
- [ ] **Step 3: Move src/components/sales/ → src/modules/sales/**
- [ ] **Step 4: Move src/components/blog/ → src/modules/blog/**
- [ ] **Step 5: Move src/components/ecosystem/ → src/modules/ecosystem/**
- [ ] **Step 6: Move src/components/dashboard/ → src/modules/dashboard/**
- [ ] **Step 7: Move src/components/admin/ → src/modules/admin/**
- [ ] **Step 8: Move src/components/docs/ → src/modules/docs/**
- [ ] **Step 9: Move layout components (Navbar, Footer) → src/modules/layout/**
- [ ] **Step 10: Move remaining feature directories**
- [ ] **Step 11: Keep src/components/ui/ in place** (shadcn/ui primitives stay)
- [ ] **Step 12: Keep src/components/ai-elements/ in place** (AI UI primitives)
- [ ] **Step 13: Update ALL imports**
- [ ] **Step 14: Add tsconfig alias @modules/* → ./src/modules/***
- [ ] **Step 15: Run tests and build**
- [ ] **Step 16: Commit**

```bash
git commit -m "refactor: move feature sections to src/modules/, keep ui primitives in src/components/"
```

### Task 9: Centralize Types

Extract scattered inline types from 78+ component files into `src/shared/types/`.

**Files:**
- Modify: `src/shared/types/api.ts` — API route request/response shapes
- Modify: `src/shared/types/database.ts` — Supabase types (from `src/lib/supabase/types.ts`)
- Modify: `src/shared/types/domain.ts` — Business types (Team, User, Key, Request, RateLimit, etc.)
- Modify: `src/shared/types/ui.ts` — Shared component props (SectionHeaderProps, ContentCardProps, etc.)
- Modify: `src/shared/types/index.ts` — Barrel re-exports

- [ ] **Step 1: Audit all inline type/interface definitions**

Search for `type .*Props`, `interface .*Props`, `type .*Response`, `interface .*Data` across components.

- [ ] **Step 2: Extract API types into api.ts**
- [ ] **Step 3: Move Supabase types into database.ts**
- [ ] **Step 4: Extract business domain types into domain.ts**
- [ ] **Step 5: Extract shared UI prop types into ui.ts**
- [ ] **Step 6: Create barrel index.ts with re-exports**
- [ ] **Step 7: Update all imports to use @shared/types**
- [ ] **Step 8: Run TypeScript compiler to verify**

```bash
bunx tsc --noEmit
```

- [ ] **Step 9: Commit**

```bash
git commit -m "refactor: centralize TypeScript types into src/shared/types/"
```

### Task 10: Remove src/components/ Leftovers

After all moves, `src/components/` should only contain:
- `ui/` — shadcn/ui primitives
- `ai-elements/` — AI UI components
- `APIStatusBadge.tsx`, `AnnouncementBarSkeleton.tsx`, `Navbar.tsx`, `Footer.tsx` — if not already moved

- [ ] **Step 1: Verify all non-ui components are moved**
- [ ] **Step 2: Move any remaining stragglers**
- [ ] **Step 3: Update components.json aliases if needed**
- [ ] **Step 4: Run full test suite**
- [ ] **Step 5: Commit**

```bash
git commit -m "refactor: finalize src/components/ cleanup, only ui primitives remain"
```

---

## Phase 4: Casing & Extension Standardization

### Task 11: Convert All .js/.jsx to .tsx

Convert ~85 .js/.jsx files to .tsx with proper TypeScript types.

**Priority order:**
1. `src/components/ui/*.jsx` (32+ shadcn files — add minimal types)
2. `src/modules/home/*.js` (CTA.js already deleted, remaining: Bento/Card.js, Testimonials.js)
3. `src/modules/ecosystem/edges/*.js` and `nodes/*.js`
4. Any remaining .js files

- [ ] **Step 1: Update components.json to set `tsx: true`**

This ensures future shadcn additions generate .tsx.

- [ ] **Step 2: Convert src/components/ui/*.jsx → .tsx**

For each file: rename, add React.ComponentPropsWithoutRef types to forwarded refs, add prop interfaces.

- [ ] **Step 3: Convert remaining .js/.jsx files → .tsx**
- [ ] **Step 4: Remove any duplicate .js + .tsx files**
- [ ] **Step 5: Update all imports (drop .js extensions if referenced)**
- [ ] **Step 6: Run TypeScript compiler**

```bash
bunx tsc --noEmit
```

- [ ] **Step 7: Commit**

```bash
git commit -m "refactor: convert all .js/.jsx files to .tsx with TypeScript types"
```

### Task 12: Standardize File & Directory Casing

**Convention:**
- **Files:** kebab-case (e.g., `sales-hero.tsx`, `section-header.tsx`)
- **Directories:** kebab-case (e.g., `blog-charts/`, `education-resources/`)
- **Exports:** PascalCase for components, camelCase for utilities/hooks
- **Hooks:** kebab-case files (e.g., `use-media-query.ts`) — already partially done in Phase 3

**Files to rename (PascalCase → kebab-case):**
All component files in `src/modules/` and `src/shared/components/`. Approximately 150+ renames.

**Directories to rename:**
- `BlogCharts/` → `blog-charts/`
- `Bento/` → `bento/`
- `ModelsSection/` → `models-section/`

**Special fixes:**
- `terminal_magic.tsx` → `terminal-magic.tsx` (snake_case → kebab-case)
- `terminal_demo_magic.js` → `terminal-demo-magic.tsx`
- `oss_users.ts` → `oss-users.ts`

**Strategy:** Rename deepest files first, then directories, to avoid git confusion.

- [ ] **Step 1: Rename directories (deepest first)**
- [ ] **Step 2: Rename all PascalCase component files to kebab-case**
- [ ] **Step 3: Rename snake_case files to kebab-case**
- [ ] **Step 4: Update ALL imports across entire codebase**
- [ ] **Step 5: Run TypeScript compiler + build**
- [ ] **Step 6: Run tests**
- [ ] **Step 7: Commit**

```bash
git commit -m "refactor: standardize all files to kebab-case, directories to kebab-case"
```

---

## Phase 5: CSS & Design System Cleanup

### Task 13: Audit and Clean globals.css

**Files:**
- Modify: `src/app/globals.css`

- [ ] **Step 1: Remove unused CSS variables**

Audit every `--var` in `:root` and `.dark` — grep for usage in codebase. Remove any with zero references.

- [ ] **Step 2: Standardize color format**

Move toward consistent format. All semantic tokens should use hex (for readability) mapped through `@theme` to Tailwind utilities.

- [ ] **Step 3: Add missing semantic utilities**

From the audit, these raw Tailwind patterns appear 3+ times and need semantic classes:
- Common hover patterns → `.hover-accent` or similar
- Common animation durations → standardize via CSS custom properties
- Common transition styles → `transition-default` utility

- [ ] **Step 4: Document each CSS variable with a comment**

Group variables: backgrounds, text, borders, semantic states, layout, chart colors.

- [ ] **Step 5: Run theme-consistency test**

```bash
bunx vitest run src/__tests__/theme-consistency.test.ts
```

- [ ] **Step 6: Commit**

```bash
git commit -m "refactor: clean globals.css, remove unused vars, add semantic utilities"
```

### Task 14: Replace Raw Tailwind Colors Across Codebase

**Files with violations (from audit):**
- `src/components/APIStatusBadge.tsx`
- `src/components/AnnouncementBarSkeleton.tsx`
- `src/modules/dashboard/DeleteKeyDialog.tsx`
- `src/modules/ecosystem/FeaturedJobSlider.tsx`
- `src/modules/admin/AdminStripeTab.tsx`
- `src/components/ai-elements/tool.tsx`
- 20+ files with `rounded-*` violations

- [ ] **Step 1: Replace raw color classes with semantic tokens**

For each file, replace `bg-red-500` → `bg-destructive`, `text-green-600` → `text-success`, etc. Check the allowlist — terminal/chart/brand files are exempt.

- [ ] **Step 2: Remove rounded corners from non-exempt components**

Replace `rounded-lg`, `rounded-md` etc. with sharp corners (remove the class). Keep rounding only on: pills, avatars, circular icons, form inputs, shadcn/ui primitives.

- [ ] **Step 3: Run theme-consistency test to verify**
- [ ] **Step 4: Run visual regression to verify no changes**

```bash
bunx playwright test e2e/visual-regression/
```

- [ ] **Step 5: Commit**

```bash
git commit -m "refactor: replace raw Tailwind colors with semantic tokens, remove rounded corners"
```

---

## Phase 6: Compound Components

### Task 15: Create SectionHeader Component

A standardized component for section headings used across all pages.

**File:** `src/shared/components/section-header.tsx`
**Test:** `src/__tests__/components/section-header.test.tsx`

**Props:**
```typescript
interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5';  // Semantic HTML tag
  size?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5';  // Visual typography size (decoupled)
  center?: boolean;
  className?: string;
  eyebrowClassName?: string;
  descriptionClassName?: string;
  children?: React.ReactNode;
}
```

- [ ] **Step 1: Write failing tests** (renders eyebrow, title, description; respects as/size decoupling; center alignment; conditional rendering)
- [ ] **Step 2: Implement SectionHeader**
- [ ] **Step 3: Run tests**
- [ ] **Step 4: Replace existing ad-hoc section headers across modules**

Search for patterns like `<p className="eyebrow">` + `<h2>` pairs and replace with `<SectionHeader>`.

- [ ] **Step 5: Visual regression check**
- [ ] **Step 6: Commit**

```bash
git commit -m "feat: create SectionHeader compound component, replace ad-hoc headers"
```

### Task 16: Create ContentCard Component

Standardized card for blog posts, industries, success stories, use cases.

**File:** `src/shared/components/content-card.tsx`
**Test:** `src/__tests__/components/content-card.test.tsx`

**Props:**
```typescript
interface ContentCardProps {
  variant?: 'standard' | 'editorial';  // standard=industries/stories, editorial=blog
  className?: string;
  children: React.ReactNode;
}

// Sub-components: ContentCard.Media, ContentCard.Body, ContentCard.Title,
// ContentCard.Description, ContentCard.Footer
```

- [ ] **Step 1: Write failing tests**
- [ ] **Step 2: Implement compound component with sub-components**
- [ ] **Step 3: Run tests**
- [ ] **Step 4: Replace existing card patterns in modules**
- [ ] **Step 5: Visual regression check**
- [ ] **Step 6: Commit**

```bash
git commit -m "feat: create ContentCard compound component, replace ad-hoc cards"
```

### Task 17: Standardize Spacing & Layout Patterns

Create utility components/classes for consistent section spacing.

**File:** `src/shared/components/section-wrapper.tsx`

**Standard patterns to enforce:**
```
Between SectionHeader & content:   pt-10 lg:pt-12
Grid gaps:                         gap-4 md:gap-6 lg:gap-8
Section padding:                   Uses inner-padding utility
Section vertical spacing:          py-16 lg:py-24 (or py-12 lg:py-16 for compact)
```

- [ ] **Step 1: Create SectionWrapper component** that applies standard vertical padding and inner-padding
- [ ] **Step 2: Audit all `<section>` elements for inconsistent padding**
- [ ] **Step 3: Replace ad-hoc section padding with SectionWrapper where appropriate**
- [ ] **Step 4: Visual regression check**
- [ ] **Step 5: Commit**

```bash
git commit -m "feat: create SectionWrapper, standardize section spacing"
```

---

## Phase 7: Quality Tooling

### Task 18: Create nixtla-standards Linter

A custom quality checker that runs alongside react-doctor. Checks Nixtla-specific conventions.

**File:** `scripts/nixtla-standards.ts`
**Test:** `src/__tests__/nixtla-standards.test.ts`

**Rules to check:**
1. **No mixed casing** — all files must be kebab-case (except `src/components/ui/`)
2. **No .js/.jsx files** — everything must be .tsx/.ts
3. **No inline type definitions** in component files (types must be in `@shared/types/` or co-located `.types.ts`)
4. **No raw Tailwind colors** outside allowlisted files (extends theme-consistency test)
5. **No rounded corners** outside allowlisted files
6. **No inline styles** (`style={{}}`) outside allowlisted files (charts, animations)
7. **All interactive elements have `data-track-*`** attributes
8. **No files over 200 lines** (warn at 200, error at 300)
9. **Imports use path aliases** (`@/`, `@shared/`, `@modules/`) not relative `../../`
10. **No `export default`** — prefer named exports for better refactoring

- [ ] **Step 1: Write tests for each lint rule**
- [ ] **Step 2: Implement nixtla-standards.ts** as a Node.js script that returns exit code 0/1
- [ ] **Step 3: Add npm script**

```json
"lint:standards": "bun run scripts/nixtla-standards.ts"
```

- [ ] **Step 4: Run and fix any remaining violations**
- [ ] **Step 5: Commit**

```bash
git commit -m "feat: add nixtla-standards linter for codebase quality enforcement"
```

### Task 19: Add react-doctor and nixtla-standards to CI

**Files:**
- Modify: `.github/workflows/test.yml`
- Create: `.github/workflows/quality.yml` (or add to existing)

- [ ] **Step 1: Add quality job to CI**

```yaml
quality:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
    - uses: oven-sh/setup-bun@v2
    - run: bun install
    - name: React Doctor
      run: npx -y react-doctor@latest . --verbose
    - name: Nixtla Standards
      run: bun run lint:standards
    - name: ESLint
      run: bun lint
```

- [ ] **Step 2: Make quality job a required check for PR merges**
- [ ] **Step 3: Test by running locally**

```bash
npx -y react-doctor@latest . --verbose
bun run lint:standards
```

- [ ] **Step 4: Commit**

```bash
git commit -m "ci: add react-doctor and nixtla-standards to CI pipeline"
```

### Task 20: Update Existing Tests for New Structure

**Files:**
- Modify: All test files with updated import paths
- Modify: `vitest.config.ts` (update coverage paths)
- Modify: `playwright.config.ts` if needed
- Modify: `src/__tests__/theme-consistency.test.ts` (update file patterns)
- Modify: `src/__tests__/analytics-coverage.test.ts` (update component paths)

- [ ] **Step 1: Update import paths in all test files**
- [ ] **Step 2: Update vitest coverage exclusion paths**
- [ ] **Step 3: Update theme-consistency test patterns**
- [ ] **Step 4: Update analytics-coverage test component list**
- [ ] **Step 5: Run full test suite**

```bash
bun run test:vitest
bunx playwright test
```

- [ ] **Step 6: Commit**

```bash
git commit -m "test: update all test imports for new directory structure"
```

---

## Phase 8: Skills (Self-Contained)

### Task 21: Inline External Skills

Replace symlinks with actual skill files so the repo is self-contained.

**Files:**
- Delete symlinks: `react-doctor`, `vercel-composition-patterns`, `vercel-react-best-practices`, `web-design-guidelines`
- Create: `.claude/skills/react-doctor/SKILL.md` (copy content from .agents/)
- Create: `.claude/skills/vercel-composition-patterns/SKILL.md` + `rules/` + `AGENTS.md`
- Create: `.claude/skills/vercel-react-best-practices/SKILL.md` + `rules/` + `AGENTS.md`
- Create: `.claude/skills/web-design-guidelines/SKILL.md`

- [ ] **Step 1: Copy skill contents from .agents/skills/ into .claude/skills/**

For each skill, copy the full directory (SKILL.md + references/ + rules/ + AGENTS.md).

- [ ] **Step 2: Remove symlinks**
- [ ] **Step 3: Verify skills still work** (invoke each via Claude Code)
- [ ] **Step 4: Commit**

```bash
git commit -m "refactor: inline external skills into repo, remove symlinks"
```

### Task 22: Create Component Creation Skill

A skill for non-technical users to create new components/sections/pages via Claude Code or Cursor.

**File:** `.claude/skills/create-component/SKILL.md`

This skill should:
1. Guide the user through what they want (section type, content, layout)
2. Show available patterns (SectionHeader + grid, SectionHeader + cards, SectionHeader + tabs, etc.)
3. Automatically apply the design system (fonts, colors, spacing, no rounded corners)
4. Use existing compound components (SectionHeader, ContentCard, SectionWrapper)
5. Add analytics tracking attributes
6. Generate tests
7. Place files in the correct module directory

**Content of the skill:**
- List of available compound components with usage examples
- Standard layout patterns (1-col, 2-col, 3-col, 4-col grids)
- Typography scale reference
- Color token reference
- Spacing rhythm reference
- "Do NOT" list (no raw colors, no rounded corners, no inline styles, no PascalCase files)
- Complete examples of creating a new section from scratch

- [ ] **Step 1: Write SKILL.md with complete guidance**
- [ ] **Step 2: Include references/examples.md with 3+ complete section examples**
- [ ] **Step 3: Test the skill** — use it to create a test section, verify output quality
- [ ] **Step 4: Commit**

```bash
git commit -m "feat: add create-component skill for non-technical users"
```

### Task 23: Create Contributing Skill

A skill for making any changes to the repo — understanding the structure, conventions, and workflow.

**File:** `.claude/skills/contributing/SKILL.md`

This skill covers:
- Repository structure (app/, shared/, modules/, components/ui/)
- File naming conventions (kebab-case)
- Type conventions (centralized in shared/types/)
- Testing requirements (TDD, 90% coverage)
- Styling rules (semantic tokens, no raw colors, no rounded corners)
- PR workflow (screenshots, CI checks, react-doctor, nixtla-standards)
- Common tasks: "How to add a new page", "How to add a new API route", "How to modify a component"

- [ ] **Step 1: Write SKILL.md**
- [ ] **Step 2: Commit**

```bash
git commit -m "feat: add contributing skill for repo onboarding"
```

---

## Phase 9: Documentation & Final Validation

### Task 24: Update DESIGN_SYSTEM.md

**File:** Create `src/DESIGN_SYSTEM.md`

Comprehensive design system reference covering:
- Color tokens (all backgrounds, text, borders, semantic states)
- Typography scale (h1–h5 responsive sizes, fonts)
- Layout patterns (sections, full-bleed, inner-padding)
- Spacing rhythm (standard gaps, paddings)
- Grid patterns (1-col, 2-col, 3-col, 4-col)
- Compound components (SectionHeader, ContentCard, SectionWrapper)
- Anti-patterns (what NOT to do)
- Examples

- [ ] **Step 1: Write DESIGN_SYSTEM.md**
- [ ] **Step 2: Commit**

### Task 25: Update architecture.md and CLAUDE.md

**Files:**
- Modify: `architecture.md` — update with new directory structure, mermaid diagrams
- Modify: `CLAUDE.md` — update file locations, component patterns, import conventions

- [ ] **Step 1: Update architecture.md** with new `shared/`, `modules/`, route groups structure
- [ ] **Step 2: Update CLAUDE.md** file locations section, path aliases, component patterns
- [ ] **Step 3: Commit**

```bash
git commit -m "docs: update architecture.md and CLAUDE.md for new structure"
```

### Task 26: Final Validation & Metrics

- [ ] **Step 1: Run react-doctor and compare with baseline**

```bash
npx -y react-doctor@latest . --verbose 2>&1 | tee /tmp/react-doctor-after.txt
diff /tmp/react-doctor-before.txt /tmp/react-doctor-after.txt
```

- [ ] **Step 2: Run nixtla-standards and verify 0 violations**

```bash
bun run lint:standards
```

- [ ] **Step 3: Run full Vitest suite with coverage**

```bash
bun run test:vitest --coverage
```

- [ ] **Step 4: Run full Playwright suite**

```bash
bunx playwright test
```

- [ ] **Step 5: Run visual regression and verify 0 pixel differences**

```bash
bunx playwright test e2e/visual-regression/
```

- [ ] **Step 6: Run production build**

```bash
bun run build
```

- [ ] **Step 7: Count final metrics**

```bash
find src -name "*.js" -o -name "*.jsx" | wc -l   # Should be 0
find src -type f | wc -l                           # Total files (should be fewer)
wc -l $(find src -type f -name "*.ts" -o -name "*.tsx") | tail -1  # Total lines
```

- [ ] **Step 8: Update docs/cleanup-baseline.md with before/after comparison**

Include: react-doctor score change, file count change, line count change, .js→.tsx conversion count, dead code removed, type definitions centralized.

- [ ] **Step 9: Create draft PR with full details**

```bash
gh pr create --draft --title "refactor: mega cleanup — reorganize, standardize, and enforce quality" --body "..."
```

- [ ] **Step 10: Commit final metrics**

```bash
git commit -m "docs: add before/after cleanup metrics"
```

---

## Summary: Expected Improvements

| Metric | Before | After (Expected) |
|--------|--------|-------------------|
| .js/.jsx files | ~85 | 0 |
| Dead code files | 4+ | 0 |
| Scattered type definitions | 78+ inline | Centralized in shared/types/ |
| Context directories | 2 (context/ + contexts/) | 1 (shared/context/) |
| Route organization | Flat | 3 groups: (marketing), (dashboard), (admin) |
| Component organization | Flat src/components/ | src/shared/ + src/modules/ + src/components/ui/ |
| Casing inconsistencies | 150+ PascalCase + 3 snake_case | All kebab-case |
| Raw Tailwind color violations | 7+ files | 0 (outside allowlist) |
| Hardcoded API keys | 3 | 0 |
| Skills as symlinks | 4 | 0 (all self-contained) |
| Compound components | 0 | 3 (SectionHeader, ContentCard, SectionWrapper) |
| Quality linters in CI | 0 | 2 (react-doctor + nixtla-standards) |
| Component creation skill | None | Full skill for non-technical users |

---

## Execution Notes

- **Each phase builds on the previous.** Do not parallelize across phases.
- **Within a phase**, tasks can often be parallelized (especially import updates).
- **Visual regression is the safety net.** Run after every structural change.
- **Commit frequently.** Each task should produce 1 commit.
- **If a test breaks**, fix immediately before proceeding.
- **The rule: zero visual regressions.** If a pixel changes, investigate.
