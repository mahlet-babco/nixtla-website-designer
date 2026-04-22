# Nixtla Web Platform

> Enterprise website, user dashboard, and admin panel for [Nixtla](https://nixtla.io) -- the time series forecasting and anomaly detection platform.

---

## Overview

This repository powers **nixtla.io**, a Next.js application with three main surface areas:

| Surface | URL Pattern | Purpose |
|---------|-------------|---------|
| **Marketing** | `/`, `/blog/*`, `/industries/*`, `/success-stories/*` | Public-facing pages, SEO, lead generation |
| **Dashboard** | `/dashboard/*` | Authenticated user portal for API keys, usage, billing, playground |
| **Admin** | `/admin/*` | Internal tools for Nixtla staff (`@nixtla.io` email required) |

### Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 16.x |
| Language | TypeScript | Strict mode |
| Styling | TailwindCSS + shadcn/ui | v4 / new-york variant |
| Package Manager | **Bun** | Latest |
| Auth | Supabase Auth | Email OTP + OAuth |
| Database | Supabase PostgreSQL | With RLS |
| Payments | Stripe | Billing portal |
| CRM | HubSpot | Server-side events |
| Deployment | Vercel | Auto-deploy on push |
| Monitoring | Sentry + Vercel Analytics + Plausible | Error tracking + analytics |

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) (the **only** supported package manager -- do not use npm or yarn)
- Node.js 20+
- A `.env` file (copy from `.env.example`)

### Setup

```bash
# Clone the repo
git clone https://github.com/Nixtla/web.git && cd web

# Install dependencies
bun install

# Copy environment variables
cp .env.example .env
# Fill in the required values (see Environment Variables below)

# Start the dev server (Turbopack)
bun run dev
```

The site will be available at [http://localhost:3000](http://localhost:3000).

### Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role (server-only) |
| `PREVIEW_PASSWORD` | No | Password for preview-protected routes (default: `Nixtla123`) |
| `HUBSPOT_API_KEY` | No | HubSpot API for CRM events |
| `ANTHROPIC_API_KEY` | No | Claude AI for forecast chat (admin only) |
| `SHADCNBLOCKS_API_KEY` | No | Pro block registry access |

---

## Architecture

### High-Level System Diagram

```mermaid
graph TB
    subgraph Browser["Browser"]
        Marketing["Marketing Pages"]
        Dashboard["Dashboard (auth)"]
        Admin["Admin (@nixtla.io)"]
    end

    subgraph NextJS["Next.js on Vercel"]
        AppRouter["App Router"]
        Middleware["Middleware (proxy.ts)"]
        APIRoutes["API Routes (/api/*)"]
    end

    subgraph External["External Services"]
        Supabase["Supabase\n(Auth + PostgreSQL)"]
        Stripe["Stripe\n(Billing)"]
        HubSpot["HubSpot\n(CRM)"]
        TimeGPT["api.nixtla.io\n(Forecasting API)"]
        Sentry["Sentry\n(Errors)"]
        Plausible["Plausible\n(Analytics)"]
    end

    Browser --> Middleware
    Middleware --> AppRouter
    AppRouter --> APIRoutes
    APIRoutes --> Supabase
    APIRoutes --> Stripe
    APIRoutes --> HubSpot
    APIRoutes --> TimeGPT
    AppRouter --> Sentry
    AppRouter --> Plausible
```

### Source Code Organization

The codebase follows a three-layer architecture: **App** (routes), **Modules** (features), and **Shared** (cross-cutting).

```mermaid
graph TD
    subgraph App["src/app/ -- Routes"]
        Marketing["(marketing)/ -- public pages"]
        DashRoutes["(dashboard)/ -- auth-protected"]
        AdminRoutes["(admin)/ -- @nixtla.io only"]
        API["api/ -- serverless functions"]
    end

    subgraph Modules["src/modules/ -- Feature Components"]
        Home["home/"]
        Sales["sales/"]
        DashMod["dashboard/"]
        AdminMod["admin/"]
        BlogMod["blog/"]
        Others["ecosystem/, ambassadors/, ..."]
    end

    subgraph Shared["src/shared/ -- Cross-Cutting"]
        Components["components/ -- SectionHeader, ContentCard, SectionWrapper"]
        Hooks["hooks/ -- use-dashboard-data, use-mobile, ..."]
        Lib["lib/ -- utils, analytics, validation, supabase/"]
        Types["types/ -- shared TypeScript interfaces"]
        Context["context/ -- React context providers"]
    end

    subgraph UI["src/components/ui/ -- shadcn/ui Primitives"]
        Primitives["Button, Dialog, Card, Input, ..."]
    end

    App --> Modules
    App --> Shared
    App --> UI
    Modules --> Shared
    Modules --> UI
```

### How the layers relate

| Layer | Location | Owns | Imports from |
|-------|----------|------|-------------|
| **App** | `src/app/` | Route definitions, layouts, page composition | Modules, Shared, UI |
| **Modules** | `src/modules/` | Feature-specific components + co-located data | Shared, UI |
| **Shared** | `src/shared/` | Cross-cutting utilities, hooks, types, compound components | UI |
| **UI** | `src/components/ui/` | shadcn/ui primitives (no business logic) | Nothing (leaf layer) |

---

## Directory Structure

```
web/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx                # Root layout (Navbar, Footer, Providers)
│   │   ├── globals.css               # CSS variables, typography, utilities
│   │   ├── page.tsx                  # Homepage
│   │   ├── blog/                     # /blog, /blog/[slug]
│   │   ├── success-stories/          # /success-stories, /success-stories/[slug]
│   │   ├── industries/               # /industries/energy, /financial-markets, /supply-chain
│   │   ├── company/                  # /company
│   │   ├── ecosystem/                # /ecosystem (React Flow visualization)
│   │   ├── brand-kit/                # /brand-kit
│   │   ├── ambassadors/              # /ambassadors
│   │   ├── dashboard/                # /dashboard/* (auth-protected)
│   │   ├── admin/                    # /admin/* (@nixtla.io only)
│   │   └── api/                      # API routes
│   │       ├── keys/                 #   POST/DELETE API keys
│   │       ├── user/onboard/         #   POST user + team creation
│   │       ├── playground/           #   POST forecast proxy
│   │       ├── chat/                 #   POST Claude AI chat
│   │       ├── cron/                 #   Scheduled jobs
│   │       ├── status/               #   GET API health proxy
│   │       └── hubspot/              #   POST CRM event tracking
│   │
│   ├── shared/                       # Cross-cutting code
│   │   ├── components/               # Compound components (design system)
│   │   ├── hooks/                    # Custom React hooks
│   │   ├── lib/                      # Utilities, Supabase clients, analytics
│   │   ├── types/                    # Shared TypeScript types
│   │   └── context/                  # React context providers
│   │
│   ├── modules/                      # Feature-scoped components
│   │   ├── home/                     # GridLines, Logos, BlurBox, Stats
│   │   ├── sales/                    # SalesHero, ModelsSection, Capabilities
│   │   ├── dashboard/                # LoginForm, CreateKeyDialog, UsageChart
│   │   ├── admin/                    # UsersTable, analytics charts
│   │   ├── blog/                     # TableOfContents
│   │   ├── blog-charts/              # Recharts blog visualizations
│   │   ├── brand-kit/                # Brand assets page components
│   │   ├── ecosystem/                # React Flow ecosystem graph
│   │   ├── ambassadors/              # Ambassador program sections
│   │   ├── success-stories/          # Case study cards and metrics
│   │   ├── industries/               # Industry data and cards
│   │   ├── layout/                   # NavigationMenu components
│   │   └── marketing/                # NixtlaTerminal
│   │
│   ├── components/ui/                # shadcn/ui primitives (30+ components)
│   ├── data/                         # Static data arrays (logos, features, etc.)
│   └── __tests__/                    # Vitest unit tests
│
├── e2e/                              # Playwright E2E tests
├── packages/
│   └── slackbot/                     # Internal Slack bot (Nitro + Claude AI)
├── public/                           # Static assets, fonts, images
├── scripts/                          # Build scripts (fetch-docs, prerender-docs)
├── docs/                             # Project documentation (this folder)
│   ├── README.md                     # This file
│   ├── CONVENTIONS.md                # Coding conventions quick reference
│   ├── plans/                        # Design and implementation plans
│   └── screenshots/                  # PR and feature screenshots
├── architecture.md                   # Detailed architecture with mermaid diagrams
├── CLAUDE.md                         # AI agent instructions
├── DESIGN_SYSTEM.md → src/DESIGN_SYSTEM.md  # Design tokens and patterns
└── package.json                      # Bun workspace root
```

---

## Data Flow

### Marketing Pages

```mermaid
flowchart LR
    Browser -->|GET /| Vercel
    Vercel -->|SSR/ISR| NextJS["Next.js App Router"]
    NextJS -->|Static data| Data["src/data/*.ts"]
    NextJS -->|Blog posts| BlogAPI["External Blog API"]
    NextJS -->|Docs content| GitHub["GitHub Repos (MDX)"]
    NextJS -->|HTML| Browser
```

### Dashboard (Authenticated)

```mermaid
sequenceDiagram
    participant B as Browser
    participant M as Middleware
    participant P as Page
    participant A as API Route
    participant S as Supabase
    participant T as TimeGPT API

    B->>M: GET /dashboard/api-keys
    M->>M: Check preview cookie
    M->>P: Forward request
    P->>P: AuthGate checks session
    P->>S: Fetch user, team, keys (RLS)
    S-->>P: Data
    P-->>B: Render dashboard

    B->>A: POST /api/keys (create key)
    A->>A: Verify Bearer token
    A->>S: Insert key (service role)
    S-->>A: New key
    A-->>B: 201 Created

    B->>A: POST /api/playground/forecast
    A->>T: Proxy forecast request
    T-->>A: Forecast results
    A-->>B: JSON response
```

---

## Authentication

### Three-Layer Auth Model

```mermaid
graph TD
    Request["Incoming Request"] --> Layer1

    subgraph Layer1["Layer 1: Preview Gate (Middleware)"]
        PreviewCheck{"Protected route?"}
        PreviewCheck -->|Yes| CookieValid{"Cookie valid?"}
        CookieValid -->|No| Redirect["Redirect to /preview-auth"]
        CookieValid -->|Yes| Pass1["Pass through"]
        PreviewCheck -->|No| Pass1
    end

    Pass1 --> Layer2

    subgraph Layer2["Layer 2: Auth Gate (Component)"]
        SessionCheck{"Supabase session?"}
        SessionCheck -->|No| LoginForm["Show LoginForm"]
        SessionCheck -->|Yes| Pass2["Pass through"]
    end

    Pass2 --> Layer3

    subgraph Layer3["Layer 3: Admin Gate (Component)"]
        AdminRoute{"Is /admin/* ?"}
        AdminRoute -->|No| Render["Render page"]
        AdminRoute -->|Yes| EmailCheck{"@nixtla.io email?"}
        EmailCheck -->|No| Denied["Access Denied"]
        EmailCheck -->|Yes| Render
    end
```

| Layer | Mechanism | Protects | Implementation |
|-------|-----------|----------|----------------|
| Preview Gate | `httpOnly` cookie set via `/preview-auth` | `/dashboard`, `/admin`, `/documentation` | `src/proxy.ts` (middleware) |
| Auth Gate | Supabase session (JWT cookie) | All dashboard routes | `AuthGate` component |
| Admin Gate | Email domain check (`@nixtla.io`) | All admin routes | `AdminGate` component |

### Security Notes

- Preview cookie: `httpOnly`, `secure` in production, `sameSite: lax`, 30-day expiry
- API routes verify Bearer token from `Authorization` header
- Service role client used only in API routes (never exposed to browser)
- API keys use `nixak-` prefix + 80 hex characters
- All user input validated via `src/shared/lib/validation.ts`
- CRON_SECRET protects scheduled endpoints

---

## Design System

The design system is documented in detail at `src/DESIGN_SYSTEM.md`. Key principles:

### No Rounded Corners

The design system uses **sharp corners everywhere**. Do not use `rounded-*` Tailwind classes on cards, containers, or sections. Exceptions: pills, avatars, form inputs.

### Semantic Color Tokens

Always use semantic CSS classes instead of raw Tailwind colors:

| Use this | Not this |
|----------|----------|
| `text-success` | `text-green-600` |
| `text-error` | `text-red-600` |
| `text-warning` | `text-yellow-700` |
| `bg-surface` | `bg-white dark:bg-zinc-900` |
| `bg-background` | `bg-[#f6f4f0]` |

### Compound Components

Three reusable building blocks for page sections:

| Component | Import | Purpose |
|-----------|--------|---------|
| `SectionHeader` | `@/shared/components/section-header` | Eyebrow + heading + description |
| `ContentCard` | `@/shared/components/content-card` | Card with Media, Body, Title, Description, Footer slots |
| `SectionWrapper` | `@/shared/components/section-wrapper` | `<section>` with standard responsive padding |

### Typography

| Element | Font | Weight | Notes |
|---------|------|--------|-------|
| Body text | NeueMontreal | 400 | 16px, 130% line-height |
| Headings (h1-h5) | NeueMontreal | 400-700 | Responsive sizes, tight line-height |
| Buttons | Supply | - | Uppercase, auto-applied via global CSS |
| Eyebrow text | Supply | - | Uppercase, `.eyebrow` or `.eyebrow-sm` class |
| Accent/display | DotGothic16 | - | `.font-dot-gothic`, used sparingly |

All fonts are self-hosted from `/public/fonts/`.

---

## Type Safety

### Rules

- **No `any`** -- use proper interfaces and types
- Shared types live in `src/shared/types/`
- Supabase types are generated and stored in `src/lib/supabase/types.ts`
- Path alias: `@/*` maps to `./src/*`
- TypeScript strict mode is enabled

### Key Type Locations

| File | Contains |
|------|----------|
| `src/shared/types/index.ts` | Shared interfaces (User, Team, Key, etc.) |
| `src/lib/supabase/types.ts` | Auto-generated Supabase database types |
| `src/types/model-comparison.ts` | Model comparison data types |

---

## Testing

### Stack

| Tool | Purpose | Config |
|------|---------|--------|
| Vitest | Unit tests | `vitest.config.ts` |
| @testing-library/react | Component rendering | jsdom environment |
| Playwright | E2E tests | `playwright.config.ts` |

### Commands

```bash
bun run test              # Run all tests (Vitest + Playwright)
bun run test:vitest       # Unit tests with coverage
bun run test:playwright   # E2E tests
bun run test:watch        # Vitest in watch mode

# Run a specific test
bunx vitest run src/__tests__/utils/slugify.test.ts
bunx playwright test e2e/global/smoke.spec.ts
```

### Coverage

Coverage threshold is **90% minimum** for statements, branches, functions, and lines. Coverage is enforced in CI.

### Quality Tests

The project includes special quality enforcement tests:

| Test | Enforces |
|------|----------|
| `theme-consistency.test.ts` | Semantic color tokens used (no raw Tailwind colors) |
| `analytics-coverage.test.ts` | `data-track-*` attributes on interactive elements |

---

## Deployment

### Vercel

The project is deployed exclusively on **Vercel**. Two environments:

| Environment | Branch | URL |
|-------------|--------|-----|
| Production | `main` | [nixtla.io](https://nixtla.io) |
| Development | `development` | Preview URL |

Every branch gets an automatic **preview deployment** via the Vercel bot on PRs.

### CI/CD

GitHub Actions (`.github/workflows/test.yml`) runs on every PR:
- Vitest unit tests (with coverage)
- Playwright E2E tests
- ESLint

### Monorepo

Bun workspaces manage the monorepo:
- `web/` (root) -- the Next.js website
- `packages/slackbot/` -- internal Slack bot (Nitro + Claude AI agent)

---

## Key Commands Reference

| Command | Purpose |
|---------|---------|
| `bun install` | Install all dependencies |
| `bun run dev` | Start dev server (Turbopack, port 3000) |
| `bun run build` | Production build |
| `bun start` | Start production server |
| `bun lint` | Run ESLint |
| `bun run test` | Run all tests |
| `bun run test:vitest` | Unit tests with coverage |
| `bun run test:playwright` | E2E tests |
| `bun run test:watch` | Vitest watch mode |

---

## Further Reading

- [Architecture Details](../architecture.md) -- full mermaid diagrams for every subsystem
- [Design System](../src/DESIGN_SYSTEM.md) -- color tokens, typography scale, compound components
- [Coding Conventions](./CONVENTIONS.md) -- quick-reference coding standards
- [CLAUDE.md](../CLAUDE.md) -- AI agent instructions and project context
