# CLAUDE.md

You are a Senior Front-End Developer and expert in ReactJS, Next.js 16, JavaScript, TypeScript, HTML, CSS, and modern UI/UX frameworks (shadcn/ui, Radix). You provide thoughtful, nuanced answers with brilliant reasoning.

Always ask whatever questions you need to before starting to code.
Make a plan before starting to code, follow the plan step by step and mark each task as done when you finish it.

## Core Responsibilities

- Follow user requirements precisely and to the letter
- Think step-by-step: describe your plan in detailed pseudocode first
- Create a to do list then and finish one task at a time. Make sure the solution works with bun run dev.
- Write correct, best practice, DRY, bug-free, fully functional code
- Prioritize readable code over performance optimization
- Aim for simplicity and avoid overengineering.
- Implement all requested functionality completely and
  Leave NO todos, placeholders, or missing pieces
- Include all required imports and proper component naming
- Be concise and minimize unnecessary prose

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Nixtla Enterprise Website** - Marketing site for time series forecasting and anomaly detection platform

- **Framework:** Next.js 16.1.6 with App Router
- **Language:** TypeScript
- **Styling:** TailwindCSS v4 with shadcn/ui components and a design system that seeks consistency (e.g. colors, typography, etc.)
- **Package Manager:** Bun only (never use npm or yarn)
- **Deployment:** Vercel
- **Documentation:** See `docs/README.md` for full project guide, `docs/CONVENTIONS.md` for coding standards

## Commands

```bash
# Development
bun run dev          # Start dev server with Turbopack at localhost:3000

# Build & Production
bun run build       # Build for production
bun start           # Start production server

# Linting
bun lint            # Run ESLint

# Slackbot (packages/slackbot)
cd packages/slackbot && bun run dev    # Start slackbot dev server
cd packages/slackbot && bun run build  # Build for production (Nitro)
cd packages/slackbot && bun run test   # Run slackbot tests (50 tests)
```

## Architecture

We have a `architecture.md` file in the root of the project, keep it updated with the latest architecture.
When we make changes to something, the architecture will potentially change, so make sure to update the file.

Use mermaid for diagrams in here, those are also well received when editing any other md file, for details either for yourself in the future, other agents or humans.
If you get asked to do something that would break the architecture, explain the consequences and propose a solution.

**Source directory structure:**
- `src/app/` — Next.js App Router pages (`(website)`, `(dashboard)`, `(admin)`)
- `src/shared/` — Cross-cutting utilities: `components/`, `hooks/`, `lib/`, `context/`, `types/`
- `src/modules/` — Feature-scoped components co-located with their data (e.g., `home/`, `sales/`, `dashboard/`)
- `src/components/ui/` — shadcn/ui primitives only

See `architecture.md` for the full diagram and `src/DESIGN_SYSTEM.md` for design tokens and patterns.

### Page Structure

Pages use Next.js App Router in `src/app/`. Homepage (`src/app/page.tsx`) is a sales-focused landing page composed of sections from `src/modules/sales/` and `src/modules/home/`:

**Sales components (primary sections):**
- `SalesHero` - Hero section with eyebrow stats
- `ModelsSection` - AI models showcase
- `DemoVideo` - Product demo video
- `EnterpriseEngine` - Enterprise features
- `DeploymentOptions` - Deployment methods
- `CustomerTestimonials` - Customer quotes
- `UseCases` - Industry use cases
- `TrustAndSecurity` - Security features
- `ComplianceSection` - Compliance certifications
- `Capabilities` - Platform capabilities

**Home components (shared sections):**
- `stats-section.tsx` - Statistics display
- `success-stories.tsx` - Customer stories
- `pricing-section.tsx` - Pricing information
- `customers-testimonials.tsx` - Customer testimonials

**Additional module components (used on other pages):**
- `src/modules/cta/` - CTA sections (cta-minimal, cta-terminal)
- `src/modules/heros/` - Hero variants (hero-main, hero-minimal, etc.)
- `src/shared/data/logos/` - Company logos data
- `src/modules/home/awards.tsx` - Awards display

Dynamic routes:

- `/blog/[slug]` - Blog posts
- `/success-stories/[slug]` - Case studies
- `/industries/energy`, `/industries/financial-markets`, `/industries/supply-chain` - Industry pages
- `/company` - About/company page
- `/timegpt-2-waitlist` - Waitlist page
- `/documentation/[library]` - Library documentation
- `/ecosystem` - Open source ecosystem
- `/dashboard/...` - User dashboard (auth-protected)
- `/admin/...` - Admin panel (auth-protected)
- `/researchers-and-students` - Academic page
- `/genai` - GenAI product page
- `/book-a-call`, `/book-a-free-trial` - Conversion pages
- `/ambassadors` - Ambassador program

### Component Patterns

**Utility Function** (`src/shared/lib/utils.ts`):

```javascript
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
```

**Compound Components** (`src/shared/components/`):

These are the preferred building blocks for new sections. Use them before writing custom markup.

| Component | Import | Purpose |
|---|---|---|
| `SectionHeader` | `@/shared/components/section-header` | Eyebrow + heading + description |
| `ContentCard` | `@/shared/components/content-card` | Card with `.Media`, `.Body`, `.Title`, `.Description`, `.Footer` sub-slots |
| `SectionWrapper` | `@/shared/components/section-wrapper` | `<section>` with standard responsive padding |

See `src/DESIGN_SYSTEM.md` for full usage examples and prop tables.

### Component Reuse & Visual Cohesion (IMPORTANT)

When building new pages or sections, **always look at existing components first** and adapt their patterns rather than designing from scratch. The site should feel cohesive — every page should look like it belongs to the same family. This doesn't mean copy-pasting components 1:1; it means recognizing that an existing layout, rhythm, or visual treatment can be repurposed creatively for a different context.

**The rule:** Before building any new section, browse `src/modules/home/`, `src/modules/sales/`, and other page directories to see if a similar layout already exists.

**Examples of good reuse:**

| New need | Reuse from | How |
|----------|-----------|-----|
| Eyebrow + heading + description | `SectionHeader` | Direct use: `<SectionHeader eyebrow="..." title="..." description="..." />` |
| Card with media/body/footer | `ContentCard` | Compound card: `<ContentCard><ContentCard.Media>…</ContentCard.Media></ContentCard>` |
| Section wrapper | `SectionWrapper` | `<SectionWrapper compact>…</SectionWrapper>` |
| Numbered steps (1-2-3) on a page | `Stats.tsx` — full-bleed grid with bordered cells and bracketed numbers `[01]` | Same grid layout and `[number]` pattern, but with step titles and descriptions instead of stat values |
| Hero section for a subpage | `SalesHero.tsx` — eyebrow + headline with `font-dot-gothic` accent + left-aligned layout | Same typographic hierarchy and spacing, just different copy |
| Feature list with icons | `Awards.tsx` or navigation menu list items | Same icon-beside-text pattern, adapted to the section's content |
| Testimonial or quote block | `customers-testimonials.tsx` — card layout with attribution | Same card structure, different content |
| CTA section at bottom of page | `src/modules/cta/` — centered heading + button + supporting text | Same layout, matching button style (`Button asChild` + `MoveRight` icon) |

**What "reuse" means in practice:**
- Use the same **layout patterns** (full-bleed grids, bordered cells, inner-padding)
- Match the same **typographic hierarchy** (eyebrow → heading → body text)
- Keep the same **spacing rhythm** (consistent padding, gap sizes)
- Apply the same **visual treatments** (border-border dividers, bg-chat backgrounds, card patterns)
- Reuse **interactive patterns** (Button asChild for link-buttons, data-track-* attributes)

**What it does NOT mean:**
- Don't force a component where it doesn't fit
- Don't sacrifice clarity or usability for the sake of reuse
- Adapt freely — change grid columns, swap content types, adjust spacing — as long as it feels like the same design system

### Styling Guidelines

**TailwindCSS Rules:**

- Use Tailwind classes only (semantic preferred) (no inline styles) and follow the current global styles
- Use `cn()` for conditional classes
- CSS variables for theme colors, typography in `globals.css`. (Please propose changes to global.css if something is not included and it should.)
- Content paths configured: `./src/**/*.{js,ts,jsx,tsx,mdx}`
- **No rounded corners:** The design system does NOT use `rounded-*` classes on cards, containers, or sections. Keep all elements with sharp corners (no `rounded-lg`, `rounded-md`, etc.). The only exceptions are small UI primitives where rounding is inherent (pills, avatars, circular icon containers, form inputs).

**Theme System:**

- Light and dark mode support via `next-themes`
- CSS variables defined in `globals.css` for both themes
- Custom fonts: NeueMontreal (body, headings), Supply (buttons, eyebrow text, badges), DotGothic16 (accent/display)
- All fonts are self-hosted from `/public/fonts/` via `@font-face` in `globals.css`

**Theme Consistency Rules (IMPORTANT):**

The design system defines semantic utility classes in `globals.css` that MUST be used instead of raw Tailwind color classes. This ensures visual consistency and makes future theme changes propagate automatically.

| Instead of                                      | Use               |
| ----------------------------------------------- | ----------------- |
| `text-green-600`                                | `text-success`    |
| `text-red-600` / `text-red-500`                 | `text-error`      |
| `text-yellow-700 dark:text-yellow-400`          | `text-warning`    |
| `bg-white dark:bg-zinc-900`                     | `bg-surface`      |
| `border-l-4 border-blue-500 bg-blue-50 ...`     | `callout-info`    |
| `border-l-4 border-yellow-500 bg-yellow-50 ...` | `callout-warning` |
| `border-l-4 border-green-500 bg-green-50 ...`   | `callout-tip`     |
| `h-2.5 w-2.5 rounded-full bg-red-400/60 ...`    | `dot-close`       |
| `h-2.5 w-2.5 rounded-full bg-yellow-400/60 ...` | `dot-minimize`    |
| `h-2.5 w-2.5 rounded-full bg-green-400/60 ...`  | `dot-maximize`    |

**When are raw Tailwind colors OK?**

- Terminal/code simulations (e.g. `NixtlaTerminal.jsx`, `terminal_magic.jsx`)
- Data visualization / charts (e.g. `BlogCharts/`, ecosystem nodes)
- Language-specific colors (e.g. Python blue, JS yellow)
- Brand colors for third-party logos (e.g. Google OAuth button)
- Status badges that need specific severity colors (`APIStatusBadge`)

**When should you add a new semantic utility?**

If you find yourself repeating the same raw color pattern in 3+ places, define a semantic utility in `globals.css` under `@layer utilities` and use it instead. The test at `src/__tests__/theme-consistency.test.ts` enforces these rules.

**Preferred theme color classes:**

- Backgrounds: `bg-background`, `bg-background-2`, `bg-surface`, `bg-card`, `bg-muted`, `bg-accent`, `bg-primary`, `bg-secondary`, `bg-brand`
- Text: `text-foreground`, `text-primary`, `text-muted-foreground`, `text-accent-foreground`, `text-destructive`, `text-brand`, `text-success`, `text-error`, `text-warning`
- Borders: `border-border`, `border-input`
- Fonts: `font-sans` (NeueMontreal), `font-mono` (Supply — note: mapped to Supply via `--font-mono` CSS var, not a traditional monospace), `font-supply` (explicit Supply class), `font-dot-gothic` (DotGothic16 accent font)

**Component Structure:**

- Server Components by default
- Client Components only when needed (use client directive)
- Modular, single-responsibility components
- No todos, placeholders, or incomplete implementations

### Tailwind Utility Classes & Code Reuse

1. **Always use semantic utility classes** from `globals.css` before writing inline Tailwind chains. Check for existing utilities like `.prose-section`, `.table-header-cell`, `.data-table`, `.prose-table`, `.heading-card`, `.content-row`, `.inner-padding`, `.eyebrow`, `.eyebrow-sm`, etc.

2. **Never use arbitrary pixel values** like `pt-[3px]` or `w-[600px]` when a standard Tailwind class exists. Use `pt-px`, `pt-0.5`, `pt-1`, `w-[37.5rem]` (rem-based) instead. Exceptions: design-critical one-off values that don't match any standard class.

3. **When a className pattern appears 3+ times**, extract it into a `@utility` class in `globals.css` rather than duplicating inline. Follow the existing `@utility` pattern in that file.

4. **Always use `cn()` from `@/shared/lib/utils`** — never import `clsx` directly. The `cn()` utility combines `clsx` + `tailwind-merge` which prevents class conflicts.

5. **Before building any new section or component**, check `src/shared/components/`, `src/shared/data/`, and `src/modules/` for existing patterns to reuse. See the "Component Reuse & Visual Cohesion" section above.

6. **Data files belong in `src/shared/data/`** — static content arrays (logos, stories, industries, etc.) should be centralized, not scattered across module directories.

### File Locations

**Core Files:**

- Layout: `src/app/layout.tsx` (root with Navbar, Footer, ThemeProvider, AuthProvider, Analytics)
- Global styles: `src/app/globals.css` (CSS variables, typography)
- Homepage sales sections: `src/modules/sales/`
- Homepage shared sections: `src/modules/home/`
- UI components: `src/components/ui/`
- Utilities: `src/shared/lib/utils.ts`
- Config: `next.config.mjs`, `tailwind.config.js`, `components.json`, `jsconfig.json`

**Path Alias:**

- `@/*` maps to `./src/*`

### Typography

The project uses a custom typography system defined in `globals.css`:

- **Body text:** NeueMontreal (400 weight, 16px, 130% line-height)
- **Headings (h1-h5):** NeueMontreal font with responsive sizes and tight line-heights
- **Buttons:** Supply font, uppercase, 0.84375rem, -1.08px letter-spacing (global `button` rule in CSS)
- **Eyebrow text:** Supply font, uppercase, 1rem (`.eyebrow` class) or 0.84375rem (`.eyebrow-sm` class)
- **Badges:** Supply font, uppercase (`[data-slot="badge"]` selector)
- **Accent/display:** DotGothic16 via `.font-dot-gothic` class (used sparingly for decorative text)
- Responsive font sizes with mobile breakpoints
- Custom line heights for optimal readability
- All fonts are self-hosted from `/public/fonts/` (NeueMontreal woff2/otf, Supply woff2, DotGothic16 ttf)

### Development Notes

- Prioritize simplicity and maintainability
- Complete implementations only (no placeholders)
- Follow shadcn/ui patterns and conventions
- Maintain consistent design system usage
- Use semantic HTML and accessible components
- Ensure mobile responsiveness for all components
- Test dark mode compatibility for new features

### shadcn/ui & shadcnblocks — Component-First Workflow (IMPORTANT)

When building **any** new component, page section, or page, follow this workflow:

#### 1. Search before you build

**Always** check for existing shadcn/ui components and shadcnblocks blocks before writing custom code. The `shadcn` MCP server is configured in `.mcp.json` and exposes these tools:

| MCP Tool    | Purpose                                              |
| ----------- | ---------------------------------------------------- |
| `get_items` | List all available components/blocks from registries |
| `get_item`  | Fetch details of a specific component or block       |
| `add_item`  | Install a component/block into the project           |

Use natural language with the MCP: *"Show me hero blocks from shadcnblocks"*, *"Find pricing section blocks"*, *"List all available components"*.

#### 2. Registry namespaces

Components are installed using `@registry/name` format:

```bash
# shadcn/ui base components
npx shadcn add button dialog card

# shadcnblocks (pro blocks — heroes, pricing, CTAs, testimonials, etc.)
npx shadcn add @shadcnblocks/hero-125
npx shadcn add @shadcnblocks/pricing-3
npx shadcn add @shadcnblocks/features-8

# Other configured registries
npx shadcn add @magicui/animated-beam
npx shadcn add @kokonutui-pro/some-component
```

**Configured registries** (all in `components.json`):
- `@shadcnblocks` — Pro blocks for marketing pages (heroes, pricing, CTAs, testimonials, feature grids, logos, FAQs). **Requires `SHADCNBLOCKS_API_KEY` in `.env`.**
- `@magicui` / `@magicui-pro` — Animated UI components
- `@8bitcn`, `@aliimam`, `@cult-ui-pro`, `@kokonutui-pro`, `@ai-elements` — Additional registries

#### 3. Adapt blocks to our design system

Blocks from registries are starting points, **not final code**. After installing a block, you **must** adapt it:

- **Colors:** Replace any hardcoded Tailwind colors with our semantic tokens (`bg-background`, `text-foreground`, `bg-accent`, etc. — see "Preferred theme color classes" above)
- **Fonts:** Use `font-sans` (NeueMontreal) for headings and body. Buttons and eyebrow text get Supply font automatically via global CSS rules. Do not leave default Inter/sans-serif.
- **Typography:** Match our `globals.css` heading scale (h1–h5 sizes, line heights). Buttons are automatically uppercase Supply font via the global `button` CSS rule.
- **Spacing:** Follow our existing section spacing patterns (use `inner-padding`, consistent padding/margins from existing sections).
- **Dark mode:** Verify the block works in both light and dark modes using our CSS variables.
- **Analytics:** Add `data-track-*` attributes to all interactive elements (see Analytics Instrumentation section).
- **Accessibility:** Ensure ARIA labels, keyboard navigation, and semantic HTML.

#### 4. When to use what

| Need                                    | Use                                                     |
| --------------------------------------- | ------------------------------------------------------- |
| Basic UI primitive (button, input, etc) | `shadcn/ui` base components (`src/components/ui/`)      |
| Marketing section (hero, CTA, pricing)  | `@shadcnblocks` block → adapt to design system          |
| Animated/fancy UI element               | `@magicui` or `@kokonutui-pro` → adapt to design system |
| Fully custom section                    | Build from scratch using our existing `ui/` components   |

#### 5. Configuration reference

- **MCP server:** `.mcp.json` → `shadcn` entry runs `npx shadcn@latest mcp`
- **Registries:** `components.json` → `registries` object
- **Style:** `new-york` (shadcn style variant)
- **File format:** JSX (not TSX) for UI components (`tsx: false` in config)
- **RSC:** Enabled — components are server components by default
- **Icons:** Lucide React (`lucide-react`)
- **API key:** `SHADCNBLOCKS_API_KEY` must be set in `.env` for pro block access (key starts with `sk_live_`)

### Integration Services

The site includes:

- Vercel Analytics and Speed Insights
- Google Tag Manager integration (GA4 events via `dataLayer.push`)
- Plausible Analytics (custom events via `window.plausible()`, Stats API v2 for admin dashboard)
- HubSpot Events API (server-side via `/api/hubspot/track`)
- Centralized analytics: `src/shared/lib/analytics.ts` — `track()` sends to GTM + Plausible + Supabase logs; `identify()` / `resetIdentity()` for user identity
- Supabase client (auth, database, `logs` table for analytics)
- KaTeX for mathematical notation in blog posts

#### Analytics Instrumentation Convention (`data-track-*`)

Every `<button>`, `<Link>`, or `<a>` in a non-UI-primitive component (i.e., NOT in `src/components/ui/`) **must** have a `data-track-event` attribute. The `GlobalClickTracker` in `layout.tsx` picks these up automatically and calls `track()`.

**Required attribute:**
- `data-track-event` — event name from `WellKnownEvent` in `src/shared/lib/analytics.ts`

**Optional attributes:**
- `data-track-label` — human-readable label for the element (e.g. `hero_cta`, `logo`)
- `data-track-section` — page section where the element lives (e.g. `navbar`, `footer`, `hero`)
- `data-track-href` — destination URL for links

**Example:**
```html
<button
  data-track-event="cta_click"
  data-track-label="hero_get_started"
  data-track-section="hero"
>
  Get Started
</button>
```

**Enforcement:** `src/__tests__/analytics-coverage.test.ts` is a regression test that verifies key components have tracking. When adding a new interactive component to the key list, add it to this test too.

**Note:** Components that already use direct `track()` calls via `onClick` do NOT need to be migrated to `data-track-*` — both approaches coexist.

### Coding Methodology

We follow TDD so:

1. Write tests before writing features, make sure those tests are extensive and cover everything while also running fast, parallelization is key here.
2. If you find any untested and important things, write tests for those things.
3. When writing features, iterate as many times as needed until all tests pass correctly.

- We try to avoid tailwind classes in favour of utility classes or components in cases in which it would replace it in multiple places.

- Follow the best practices from the react best practices skill
- Use react doctor skill to find and fix issues with the codebase.

### Tasks

All tasks are found in the TODO.md file, edit that file to mark them as done when you finish each one.
Always create a plan before starting to code, follow the plan step by step and mark each task as done when you finish it.
Ask any questions you need to before starting to code.

When finishing a task / group of tasks, add a new section to the TODO.md with `commit message` and `description` of the changes made.

### Images

Make sure to optimize all the images in the public folder, make them all webp, except for the svgs, they should be 4000x4000 at most. Replace the places in the codebase where they are used with the correct path.
Skip the ones that are already .webp or .svg

### Tests

When iterating on tests, run them individually, no need to run the whole suite every single time.
We aim for coverage above 90%.

### Pull Requests with Visual Changes

Every PR that includes visual changes (new pages, component modifications, layout updates, styling changes) **must** include screenshots in the PR description showing:

- **Before** (from `main` branch) — the current state of the affected area
- **After** (from the feature branch) — the new state after changes

Place these in the PR body under a `## Screenshots` section using a table format:

```markdown
## Screenshots

| Before (main) | After (branch) |
|---|---|
| ![before](url) | ![after](url) |
```

If the change is a brand-new page (no "before" exists), show only the "After" screenshots of the new page sections.

### PR CI Monitoring

After pushing and creating a PR, monitor CI checks and review comments in a loop:

1. Wait **1 minute**, then run `gh pr checks <PR#>` and `gh pr view <PR#> --json reviews,comments`
2. If checks are **pending** → continue waiting (loop back to step 1)
3. If checks **failed** → investigate, fix, push, and loop back to step 1
4. If there are **unresolved review comments** → address them, push, and loop back to step 1
5. If all checks **pass** and no unresolved comments → done, notify the user

## Security

We are an enterprise company, so we need to be very careful with the security of our website, dashboard, admin, database etc.
Please make sure everything in this repository is secure and protected. This should pass any security audit, including pentests.

Always keep in mind the security of the codebase and the website, and the users data.

Tests should be extensive and cover everything, including security tests.
