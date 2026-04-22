# Nixtla Web Architecture

> **Framework:** Next.js 16 (App Router) · **Language:** TypeScript · **Styling:** TailwindCSS v4 + shadcn/ui · **Deployment:** Vercel

---

## High-Level Overview

```mermaid
graph TB
    subgraph Client["Browser"]
        Navbar["Navbar + Navigation Menu"]
        Pages["Page Content"]
        Footer["Footer"]
    end

    subgraph Proxy["Middleware (proxy.ts)"]
        RateLimit["Rate Limiting"]
        AdminAuthGate["Admin API Auth Header Check"]
        PreviewGate["Preview Auth Gate (/documentation)"]
        BlogRedirect["Blog URL Normalization"]
    end

    subgraph Auth["Authentication"]
        Supabase["Supabase Auth"]
        AuthGate["AuthGate (session)"]
        AdminGate["AdminGate (@nixtla.io)"]
        PreviewAuth["Preview Password (HMAC)"]
    end

    subgraph Content["Content Sources"]
        GitHub["GitHub Repos (docs)"]
        BlogCMS["External Blog API"]
        StaticData["Hardcoded Data (stories, industries, logos)"]
    end

    subgraph Services["External Services"]
        Sentry["Sentry (errors)"]
        VercelAnalytics["Vercel Analytics + Speed Insights"]
        PostHog["PostHog (analytics)"]
        GTM["Google Tag Manager"]
        Plausible["Plausible (custom events)"]
        HubSpot["HubSpot (forms + CRM)"]
        StatusAPI["status.nixtla.io"]
        Stripe["Stripe (billing)"]
    end

    Client --> Proxy
    Proxy --> Pages
    Pages --> Auth
    Content --> Pages
    Pages --> Services
```

---

## Route Map

```mermaid
graph LR
    subgraph Public["Public Routes (website)"]
        Home["/"]
        Blog["/blog · /blog/[slug]"]
        Stories["/success-stories · [slug]"]
        Industries["/industries · [slug]"]
        Company["/company"]
        Ecosystem["/ecosystem"]
        Waitlist["/timegpt-2-waitlist"]
        GenAIWaitlist["/genai-waitlist"]
        BookCall["/book-a-call"]
        BookTrial["/book-a-free-trial"]
        FreeTrial["/free-trial"]
        BrandKit["/brand-kit"]
        Ambassadors["/ambassadors"]
        Researchers["/researchers-and-students"]
        AppDemo["/app/demo"]
    end

    subgraph Protected["Preview-Password Protected"]
        Docs["/documentation/[library]/[...slug]"]
    end

    subgraph AuthRequired["Supabase Auth Required"]
        DashPages["dashboard: api-keys, usage, billing, playground,\nteam, account, forecast-chat, model-comparison"]
        AdminPages["admin: users, analytics — @nixtla.io only"]
    end

    subgraph API["API Routes"]
        Status["/api/status"]
        Keys["POST /api/keys\nDELETE /api/keys/[id]"]
        Onboard["POST /api/user/onboard"]
        Forecast["POST /api/playground/forecast"]
        Chat["POST /api/chat"]
        Cron["GET /api/cron/rate-limit-revert"]
    end

    PreviewAuth["/preview-auth"] --> Protected
    Protected --> AuthRequired
```

### Route Details

| Route                                | Type                   | Protection                                       | Notes                                             |
| ------------------------------------ | ---------------------- | ------------------------------------------------ | ------------------------------------------------- |
| `/`                                  | Static (revalidate 1w) | Public                                           | Homepage with sales sections                      |
| `/blog`                              | Static (revalidate 1h) | Public                                           | Blog list from external CMS                       |
| `/blog/[slug]`                       | Dynamic                | Public                                           | Individual blog posts                             |
| `/success-stories`                   | Static                 | Public                                           | Customer case studies                             |
| `/success-stories/[slug]`            | Dynamic                | Public                                           | Individual case study                             |
| `/industries/[slug]`                 | Static                 | Public                                           | Industry-specific pages                           |
| `/company`                           | Static (revalidate 1w) | Public                                           | Company info                                      |
| `/ecosystem`                         | Static                 | Public                                           | React Flow visualization                          |
| `/brand-kit`                         | Static                 | Public                                           | Brand assets, logos, colors, typography downloads |
| `/ambassadors`                       | Static                 | Public                                           | Ambassador program                                |
| `/researchers-and-students`          | Static                 | Public                                           | Academic/researcher page                          |
| `/timegpt-2-waitlist`                | Static                 | Public                                           | TimeGPT-2 waitlist                                |
| `/genai-waitlist`                    | Static                 | Public                                           | GenAI waitlist                                    |
| `/book-a-call`                       | Static                 | Public                                           | Sales call booking                                |
| `/book-a-free-trial`                 | Static                 | Public                                           | Free trial booking                                |
| `/free-trial`                        | Static                 | Public                                           | Free trial page                                   |
| `/app/demo`                          | Static                 | Public                                           | Interactive demo                                  |
| `/documentation`                     | Static                 | Preview password                                 | Docs index                                        |
| `/documentation/[library]`           | SSG                    | Preview password                                 | Library index (8 libraries)                       |
| `/documentation/[library]/[...slug]` | SSG                    | Preview password                                 | Doc pages (326+ pages)                            |
| `/dashboard/*`                       | Static + Client        | Supabase session                                 | User dashboard                                    |
| `/admin/*`                           | Static + Client        | Supabase session + @nixtla.io                    | Admin panel                                       |
| `/preview-auth`                      | Dynamic                | Public                                           | Password gate form                                |
| `/api/status`                        | API Route              | Public                                           | Proxies status.nixtla.io                          |
| `/api/keys`                          | API Route              | Supabase session + team ownership                | Create/update API keys                            |
| `/api/keys/[id]`                     | API Route              | Supabase session + key ownership                 | Delete/modify key                                 |
| `/api/user/onboard`                  | API Route              | Supabase session                                 | Create user + personal team                       |
| `/api/playground/forecast`           | API Route              | User's API key                                   | Proxy to TimeGPT API                              |
| `/api/chat`                          | API Route              | Supabase session                                 | AI chat streaming (AI SDK + Anthropic)            |
| `/api/sandbox`                       | API Route              | Supabase session                                 | Run code in Vercel Sandbox                        |
| `/api/timegpt/forecast`              | API Route              | Supabase session                                 | Direct TimeGPT forecast                           |
| `/api/timegpt/cross-validation`      | API Route              | Supabase session                                 | TimeGPT cross-validation                          |
| `/api/hubspot/track`                 | API Route              | Internal                                         | Track events to HubSpot                           |
| `/api/logs`                          | API Route              | Internal (rate limited)                          | Log analytics events to Supabase                  |
| `/api/team/clamp-limits`             | API Route              | Admin                                            | Clamp team rate limits to plan ceiling            |
| `/api/admin/*`                       | API Route              | Bearer token + @nixtla.io                        | Admin user/key/analytics management               |
| `/api/cron/rate-limit-revert`        | Cron API Route         | CRON_SECRET                                      | Revert expired rate limit overrides               |

---

## Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant P as proxy.ts
    participant PA as /preview-auth
    participant AG as AuthGate/AdminGate
    participant S as Supabase

    U->>P: Request /documentation
    P->>P: Check nixtla-preview-auth cookie
    alt No valid cookie
        P->>U: Redirect to /preview-auth?redirect=/documentation
        U->>PA: Enter password
        PA->>PA: Server Action validates password
        PA->>PA: Generate HMAC token (Timestamp + Signature)
        PA->>U: Set httpOnly cookie with HMAC (30 days) + redirect
    end
    P->>AG: Pass through to page

    U->>AG: Request /dashboard or /admin
    AG->>S: Check session
    alt No session
        AG->>U: Show LoginForm
    else Session exists (admin route)
        AG->>AG: Check email domain
        alt Not @nixtla.io
            AG->>U: Show "Access Denied"
        else Valid
            AG->>U: Render dashboard/admin content
        end
    end
```

**Key security points:**

- Preview password cookie (`nixtla-preview-auth`) stores an HMAC signature (`timestamp.signature`) to prevent tampering, not plaintext
- Cookie is `httpOnly`, `secure` in production, and `sameSite: lax`
- `PREVIEW_PASSWORD` env var is server-only (required — throws at startup if missing)
- `AdminGate`/`AuthGate` do NOT render children when unauthenticated (no hidden DOM)
- Only `/documentation` is preview-password protected; `/dashboard` and `/admin` use Supabase auth directly

---

## Dashboard Architecture

```mermaid
graph TB
    subgraph Client["Browser"]
        A[Dashboard Pages] --> B[Supabase Client + RLS]
        A --> C[Next.js API Routes]
        A --> H[Dashboard Data Hooks]
        H --> B
        H --> C
    end

    subgraph Server["Next.js API Routes"]
        C --> D[Supabase Service Role Client]
        C --> E[Auth Verification]
        C --> F[TimeGPT API Proxy]
    end

    subgraph Supabase["Supabase"]
        B --> G[(PostgreSQL)]
        D --> G
        G --> RLS[RLS Policies]
        G --> Views[Views: auth_info, usage, etc.]
    end
```

### Dashboard Data Flow

| Data                       | Access Method                   | Auth                          |
| -------------------------- | ------------------------------- | ----------------------------- |
| User profile (read/update) | Supabase client + RLS           | Session cookie                |
| Team info                  | Supabase client + RLS           | Session cookie                |
| API keys (list)            | Supabase client + RLS           | Session cookie                |
| API key (create)           | `POST /api/keys`                | Bearer token + team ownership |
| API key (delete)           | `DELETE /api/keys/[id]`         | Bearer token + key ownership  |
| User onboarding            | `POST /api/user/onboard`        | Bearer token + email match    |
| Forecast proxy             | `POST /api/playground/forecast` | User's API key → TimeGPT      |
| AI chat                    | `POST /api/chat`                | Bearer token → Anthropic      |
| Usage stats                | Supabase client + RLS           | Session cookie                |
| Team members               | Supabase client + RLS           | Session cookie                |

### Dashboard Pages

| Route                          | Feature              | Key Components                                                          |
| ------------------------------ | -------------------- | ----------------------------------------------------------------------- |
| `/dashboard/api-keys`          | API key CRUD         | `CreateKeyDialog`, `DeleteKeyDialog`, `EditKeyDialog`, `UsageProgressBar` |
| `/dashboard/usage`             | Analytics charts     | `UsageChart` (shadcn/recharts bar chart), period tabs                   |
| `/dashboard/playground`        | Forecast testing     | `ForecastChart` (line chart), file upload, model selector               |
| `/dashboard/pricing-billing`   | Plan info            | Free tier display, contact sales CTA                                    |
| `/dashboard/account`           | Profile settings     | Form with save, delete account with confirmation                        |
| `/dashboard/team`              | Member list          | Avatar, role badges                                                     |
| `/dashboard/forecast-chat`     | AI chat interface    | Chat input, streaming responses, TimeGPT integration                    |
| `/dashboard/model-comparison`  | Model comparison     | Side-by-side model output comparison                                    |

### New User Flow

1. Sign in via OTP or OAuth → session established
2. `AuthGate` detects session → calls `POST /api/user/onboard`
3. Onboard route creates user + "Personal" team (50 calls/month, 200/min)
4. Redirect to `/dashboard/api-keys`

---

## Source Code Architecture

The codebase follows a **modular architecture** with two main directories under `src/`:

- **`modules/`** — Feature-specific components organized by domain (page sections, layout, dashboard)
- **`shared/`** — Cross-cutting concerns: reusable components, hooks, lib utilities, types, contexts, data, and shadcn/ui primitives

```mermaid
graph TB
    subgraph "src/"
        subgraph Modules["modules/ (Feature Modules)"]
            About["about/"]
            Admin["admin/"]
            Blog["blog/"]
            CaseStudy["case-study/"]
            Company["company/"]
            CTA["cta/"]
            Dashboard["dashboard/"]
            Features["features/"]
            Forms["forms/"]
            Heros["heros/"]
            Home["home/"]
            Layout["layout/"]
            Pricing["pricing/"]
            Showcase["showcase/"]
        end

        subgraph Shared["shared/ (Cross-Cutting)"]
            SharedComponents["components/"]
            SharedContext["context/"]
            SharedData["data/"]
            SharedHooks["hooks/"]
            SharedLib["lib/"]
            SharedTypes["types/"]
            SharedUtils["utils/"]
        end

        subgraph App["app/ (Next.js Route Groups)"]
            WebsiteGroup["(website)/ — public marketing routes"]
            DashboardGroup["dashboard/ — auth-protected user portal"]
            AdminGroup["admin/ — @nixtla.io only"]
            APIGroup["api/ — serverless API routes"]
        end
    end

    Modules -->|import| Shared
    App -->|uses| Modules
    App -->|uses| Shared
```

### Modules (`src/modules/`)

Each module is a self-contained feature area with its own components. Modules with barrel files export via `index.ts`.

| Module         | Purpose                                  | Key Exports                                                                                                                                  |
| -------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `about/`       | About/company page section               | `AboutCompany`                                                                                                                               |
| `admin/`       | Admin panel (user management, analytics) | `AdminSidebar`, `UsersTable`, `UserDetailModal`, tabs (`GeneralInfoTab`, `AdminApiKeysTab`, `AdminStripeTab`, `AdminUsageTab`), `RateLimitForm` |
| `blog/`        | Blog listing and article UI              | `BlogGrid`, `BlogPost`                                                                                                                       |
| `case-study/`  | Case study pages                         | `CaseStudyCustomer`, `CaseStudyIndustry`                                                                                                     |
| `company/`     | Company page components                  | `CompanyG2DeploymentOptions`, `G2Stars`                                                                                                      |
| `cta/`         | Call-to-action sections                  | `CtaMinimal`, `CtaTerminal`                                                                                                                  |
| `dashboard/`   | User dashboard                           | `AuthGate`, `AdminGate`, `LoginForm`, `DashboardSidebar`, `CreateKeyDialog`, `DeleteKeyDialog`, `EditKeyDialog`, `UsageChart`, `UsageProgressBar`, `OnboardingModal` |
| `features/`    | Feature display sections                 | `FeaturesAccordion`, `FeaturesDetail`, `FeaturesGrid`, `FeaturesShowcase`, `FeaturesSplit`, `FeaturesStats`                                  |
| `forms/`       | Form components                          | `FormHubspot`                                                                                                                                |
| `heros/`       | Hero section variants                    | `HeroCompany`, `HeroEcosystem`, `HeroFixed`, `HeroMain`, `HeroMinimal`                                                                      |
| `home/`        | Homepage sections                        | `Awards`, `Capabilities`, `ComplianceMedia`, `CustomersTestimonials`, `DemoVideo`, `DeploymentOptions`, `EducationResources`, `ModelSection`, `PricingSection`, `StatsSection`, `SuccessStories`, `TrustAndSecurity`, `UseCases` |
| `layout/`      | Global layout components                 | `Footer`, `LayoutWrapper`, `Navbar`, navigation menus (platform, use-cases, developers, resources)                                          |
| `pricing/`     | Pricing page components                  | `PricingCards`                                                                                                                               |
| `showcase/`    | Showcase/display sections                | `ShowcaseCommunity`, `ShowcaseCustomers`, `ShowcaseDemos`, `ShowcaseFlow`, `ShowcaseModels`, `ShowcaseTestimonials`                           |

### Shared (`src/shared/`)

Cross-cutting utilities and state shared across modules:

```
src/shared/
├── components/                  # Reusable components + shadcn/ui primitives
│   ├── ui/                      # shadcn/ui primitives (button, card, dialog, sheet, tabs, ...)
│   ├── ai-elements/             # AI-themed UI components
│   ├── content-card/            # Reusable content card (compound component)
│   ├── section-header/          # Standard section header (eyebrow + heading + description)
│   ├── section-wrapper/         # Standard section wrapper with consistent padding
│   ├── animations/              # Animation components
│   ├── announcement-bar/        # Top-of-page announcements
│   ├── api-status/              # Live API status indicator
│   ├── app/                     # App-level components (chatbot-demo-autoplay)
│   ├── blog/                    # Blog-specific components + BlogCharts (recharts)
│   ├── blur-box/                # Blur effect component
│   ├── brand-kit/               # Brand assets components
│   ├── breadcrumbs/             # Breadcrumb navigation
│   ├── carousel-nav/            # Carousel navigation
│   ├── chat-input/              # Chat input component
│   ├── company/                 # Company-specific components
│   ├── cookies-banner/          # Cookie consent banner
│   ├── ecosystem-flow/          # React Flow ecosystem visualization
│   ├── expandable-list/         # Expandable list component
│   ├── feature-list/            # Feature list display
│   ├── feature-tabs/            # Tabbed feature display
│   ├── github-link/             # GitHub link component
│   ├── grid-lines/              # Grid lines visual
│   ├── laurel-wreath-award/     # Award badge component
│   ├── section-header/          # Eyebrow + heading + description compound
│   ├── section-wrapper/         # Section with standard responsive padding
│   ├── stats-list/              # Stats display
│   ├── table/                   # Data table components
│   ├── testimonial/             # Testimonial card
│   ├── theme-toggle/            # Dark/light mode toggle
│   ├── tracker-metrics/         # Metrics tracker (GTM, Plausible, PostHog, page-view, click-tracking)
│   ├── waitlist-sheet/          # Waitlist slide-over
│   ├── client-error-tracker.tsx # Client-side error tracking
│   ├── session-tracker.tsx      # Session lifecycle tracking
│   └── posthog-provider.tsx     # PostHog analytics provider
│
├── context/
│   ├── cookie-consent-context.tsx   # Cookie consent state
│   ├── dashboard-data-context.tsx   # Dashboard data provider
│   ├── github-stars-context.tsx     # GitHub stars + total downloads provider
│   └── theme-provider-context.tsx   # Theme provider context
│
├── data/                        # 17 subdirectories — static content arrays
│   ├── about/                   # About page data
│   ├── ambassadors/             # Ambassador program data
│   ├── community/               # Community data
│   ├── company/                 # Company page data
│   ├── deployments-options/     # Deployment options data
│   ├── ecosystem/               # Ecosystem data
│   ├── footer/                  # Footer navigation data
│   ├── forms/                   # Form configuration data
│   ├── home/                    # Homepage section data
│   ├── industries/              # Industry pages data
│   ├── logos/                   # Logo/partner data
│   ├── models/                  # AI models data
│   ├── navigation/              # Navigation menu data
│   ├── pricing/                 # Pricing tiers data
│   ├── researchers/             # Researchers page data
│   └── stories/                 # Success stories data
│
├── hooks/
│   ├── use-api-status.ts        # API status polling
│   ├── use-blog-post.tsx        # Blog post data fetching
│   ├── use-carousel-nav.ts      # Carousel navigation
│   ├── use-chat-input.ts        # Chat input state management
│   ├── use-dashboard-data.ts    # Dashboard hooks (useUserTeam, useApiKeys, useUsageStats, etc.)
│   ├── use-dashboard-link.ts    # Dashboard link generation
│   ├── use-ecosystem-layout.ts  # Ecosystem page layout
│   ├── use-header-offset.ts     # Header offset calculation
│   ├── use-hubspot-form.ts      # HubSpot form integration
│   ├── use-in-view.ts           # Intersection observer
│   ├── use-is-nixtla-user.ts    # Nixtla user detection
│   ├── use-media-query.ts       # Media query hook
│   ├── use-mobile.ts            # Mobile detection
│   └── use-scramble.tsx         # Text scramble animation
│
├── lib/
│   ├── admin-auth.ts            # Admin authentication helpers
│   ├── admin-utils.ts           # Admin utility functions
│   ├── analytics.ts             # Centralized analytics (track, identify — GTM + Plausible + Supabase + PostHog)
│   ├── csp-nonce.ts             # CSP nonce generation (server-only via Next.js cache/headers)
│   ├── docs-navigation.ts       # Documentation nav helpers
│   ├── format.ts                # Formatting utilities
│   ├── generate-future-dates.ts # Date generation utilities
│   ├── get-github-stars.ts      # GitHub API stars fetcher
│   ├── get-total-downloads.ts   # NPM download stats
│   ├── hubspot-form-styles.ts   # HubSpot form styling
│   ├── links.ts                 # Shared link constants
│   ├── mdx-preprocessor.ts      # MDX content preprocessing
│   ├── posthog.ts               # PostHog analytics client
│   ├── preview-token.ts         # HMAC preview auth token creation & verification
│   ├── rate-limit.ts            # Rate limiter instances for each route group
│   ├── rate-limiter.ts          # RateLimiter class (in-memory sliding window)
│   ├── strip-html.ts            # HTML stripping utility
│   ├── timegpt-utils.ts         # TimeGPT API helpers
│   ├── usage-bucketing.ts       # Usage data bucketing
│   ├── utils.ts                 # General utilities (cn, etc.)
│   ├── validation.ts            # Input validation (25+ validators)
│   ├── vercel-sandbox.ts        # Vercel Sandbox wrapper
│   └── supabase/
│       ├── auth-context.tsx     # React context for auth state (AuthProvider, useAuth)
│       ├── client.ts            # Browser-side Supabase client (anon key)
│       ├── cookie-utils.ts      # Cookie handling utilities
│       ├── queries.ts           # Query helpers (getUserByEmail, createUser, createTeam, etc.)
│       ├── server.ts            # Server-side Supabase client (service role key, cached)
│       └── types.ts             # Supabase type definitions
│
├── types/
│   ├── index.ts                 # Common type exports
│   ├── blog.ts                  # Blog types
│   ├── charts.ts                # Chart types
│   ├── model-comparison.ts      # Model comparison types
│   └── statsType.ts             # Stats type definitions
│
└── utils/
    ├── price-format.ts          # Price formatting
    └── slugify.ts               # URL slug generation
```

### API Routes (`src/app/api/`)

```
src/app/api/
├── admin/
│   ├── analytics/route.ts       # GET: admin analytics dashboard data
│   ├── test-key/route.ts        # POST: test API key validity
│   └── users/
│       ├── route.ts             # GET: list users (search, sort, paginate)
│       └── [id]/
│           ├── keys/route.ts    # GET/POST/PUT: manage user API keys
│           ├── logs/route.ts    # GET: user audit/analytics logs
│           ├── rate-limits/
│           │   ├── route.ts     # GET/PUT: view/update rate limits
│           │   └── overrides/route.ts # POST/DELETE: temporary overrides
│           ├── stripe/route.ts  # GET/DELETE: Stripe subscription mgmt
│           └── usage/route.ts   # GET: user usage analytics
├── chat/route.ts               # POST: AI chat with Claude (AI SDK streaming)
├── cron/rate-limit-revert/route.ts # GET: revert expired rate limit overrides (CRON_SECRET protected)
├── hubspot/track/route.ts      # POST: track events to HubSpot
├── keys/
│   ├── route.ts                # POST/PUT: create/update API key
│   └── [id]/route.ts           # DELETE/PATCH: deactivate/modify key
├── logs/route.ts               # POST: log analytics events to Supabase
├── playground/forecast/route.ts # POST: proxy forecast to TimeGPT API
├── sandbox/route.ts            # POST: run code in Vercel Sandbox
├── status/route.ts             # GET: proxy status.nixtla.io
├── team/clamp-limits/route.ts  # POST: clamp team rate limits to plan ceiling
├── timegpt/
│   ├── forecast/route.ts       # POST: direct TimeGPT forecast
│   └── cross-validation/route.ts # POST: TimeGPT cross-validation
└── user/onboard/route.ts       # POST: create user + personal team
```

All API routes use centralized validation from `src/shared/lib/validation.ts` (25+ validators)
and rate limiting from `src/shared/lib/rate-limit.ts`.

---

## Documentation Content Pipeline

```mermaid
flowchart LR
    A["GitHub Repos\n(nixtla/nixtla, nixtla/docs)"] -->|scripts/fetch-docs.ts| B["public/github/nixtla/\n(raw MDX + assets)"]
    B -->|scripts/prerender-docs.ts| C["Pre-rendered JSON\n+ nav.json"]
    C -->|Build time SSG| D["/documentation/[library]/[...slug]"]
    D -->|MdxRenderer| E["Rendered page\nwith sidebar nav"]
```

**8 Libraries:** TimeGPT, StatsForecast, MLForecast, NeuralForecast, HierarchicalForecast, CoreForecast, DatasetsForecast, UtilsForecast

---

## Styling System

| Layer             | Technology                                                                             | Details                                       |
| ----------------- | -------------------------------------------------------------------------------------- | --------------------------------------------- |
| CSS Framework     | TailwindCSS v4                                                                         | Utility-first, custom config                  |
| CSS Architecture  | BEM (Block Element Modifier)                                                           | Segmented CSS files in `src/styles/`          |
| Component Library | shadcn/ui (new-york)                                                                   | Multiple components                           |
| Theme             | CSS Variables + next-themes                                                            | Light/dark mode                               |
| Fonts             | NeueMontreal (body + headings), Supply (buttons/eyebrow), DotGothic16 (accent/display) | Self-hosted via `@font-face`                  |
| Colors            | Semantic variables                                                                     | `--primary`, `--accent`, `--background`, etc. |

### CSS Layer Hierarchy

The global entry point `src/app/globals.css` imports all style layers in strict order. All style partials live in `src/styles/`:

```
globals.css
├── @import "tailwindcss"              # TailwindCSS v4 engine
├── @import "tw-animate-css"           # Animation utilities
├── @custom-variant dark               # Dark mode via .dark class
│
├── src/styles/fonts.css               # @font-face declarations (NeueMontreal, Supply, DotGothic16)
├── src/styles/tokens.css              # Design tokens + Tailwind theme bridge
├── src/styles/base.css                # Global base resets and defaults
├── src/styles/typography.css          # Typographic scale and utilities
├── src/styles/components.css          # BEM component styles (import aggregator)
├── src/styles/modules.css             # BEM module styles (import aggregator)
├── src/styles/utilities.css           # Custom @utility classes
├── src/styles/animations.css          # Keyframe animations
└── src/styles/responsive.css          # Responsive overrides
```

### BEM Component Styles (`src/styles/components/`)

Shared React components map to isolated BEM CSS files. `components.css` acts as an import aggregator:

| File                  | Component                     | Key Classes                                                       |
| --------------------- | ----------------------------- | ----------------------------------------------------------------- |
| `buttons.css`         | Base button typography        | `button` (Supply font, uppercase, eyebrow-sm)                     |
| `article.css`         | Blog/article rich text        | `.blog-post`, `.article-content`, code blocks, lists, links       |
| `tables.css`          | Global table styles           | `table`, `th`, `td` (wrapped in `@layer base`)                    |
| `awards.css`          | G2 laurel wreath badges       | `.award-title`, `.award-subtitle`, `.wreath-filter`               |
| `stats-list.css`      | Stats display                 | `.stats__item`, `.stats__result`, `.stats__caption`               |
| `feature-list.css`    | Feature list variants         | `.feature-list--outcomes`, `.feature-item--inline`, `.feature-list__media` |
| `expandable-list.css` | Accordion/expandable list     | `.expandable-list__item`, `.expandable-list__trigger`, `.expandable-list__content` |
| `card.css`            | Content card                  | `.card`, `.card__title`, `.card__content--default`, `.card__footer` |

### BEM Module Styles (`src/styles/modules/`)

Module-specific styles map to feature domains in `src/modules/`. `modules.css` is the import aggregator:

| File             | Module          | Key Classes                                                    |
| ---------------- | --------------- | -------------------------------------------------------------- |
| `about.css`      | About page      | `.about__*` elements                                           |
| `blog.css`       | Blog            | `.blog__*` grid, cards, tags                                   |
| `case-study.css` | Success stories | `.case-study__*` layouts, customer/industry variants           |
| `cta.css`        | CTAs            | `.cta__*` terminal, minimal variants                           |
| `features.css`   | Features        | `.features__*` accordion, grid, split layouts                  |
| `forms.css`      | Forms           | `.form__*` HubSpot integration styles                          |
| `heros.css`      | Hero sections   | `.hero__*` main, fixed, minimal, company variants              |
| `pricing.css`    | Pricing         | `.pricing__*` card layouts                                     |
| `showcase.css`   | Showcase        | `.showcase__*` community, customers, demos, flow, testimonials |

**Theme colors (light → dark):**

- Background: `#f6f4f0` → `#09090b`
- Primary: `#09090b` → `#ffffff`
- Accent: `#22c55e` (green, both modes)

---

## Middleware (`proxy.ts`)

`src/proxy.ts` is the Next.js middleware file (the conventional `middleware.ts` name is not required). It runs on every request before route handlers.

```mermaid
flowchart TD
    Req["Incoming Request"] --> RateCheck{"Rate-limited\nroute?"}
    RateCheck -->|Yes| RateResult{"Allowed?"}
    RateResult -->|No| TooMany["429 Too Many Requests"]
    RateResult -->|Yes| AdminCheck
    RateCheck -->|No| AdminCheck{"Admin API\n(/api/admin/*)"}
    AdminCheck -->|No Bearer| Unauthorized["401 Unauthorized"]
    AdminCheck -->|Has Bearer| PreviewCheck
    AdminCheck -->|Not admin route| PreviewCheck{"Route needs\npreview auth?\n(/documentation)"}
    PreviewCheck -->|Yes| CookieCheck{"Valid HMAC\ncookie?"}
    CookieCheck -->|No| Redirect["Redirect to /preview-auth"]
    CookieCheck -->|Yes| BlogCheck
    PreviewCheck -->|No| BlogCheck{"Blog URL with\nunderscores?"}
    BlogCheck -->|Yes| BlogRedirect["301 redirect\n(underscores → hyphens)"]
    BlogCheck -->|No| PassThrough["NextResponse.next()\n+ x-pathname header"]
```

**Rate limiters enforced in proxy.ts:**

| Limiter              | Max Requests | Window | Protected Routes       |
| -------------------- | ------------ | ------ | ---------------------- |
| `adminApiLimiter`    | 60/min       | 60s    | `/api/admin/*`         |
| `keysApiLimiter`     | 30/min       | 60s    | `/api/keys/*`          |
| `onboardLimiter`     | 5/min        | 60s    | `/api/user/onboard`    |
| `previewAuthLimiter` | 10/min       | 60s    | `/preview-auth`        |
| `logsApiLimiter`     | 30/min       | 60s    | `/api/logs`            |

**Preview-only protected routes:** `/documentation` (not `/dashboard` or `/admin`)

---

## External Integrations

| Service              | Purpose                         | Config / Notes                                                                                   |
| -------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------ |
| Supabase             | Auth + user/team/key management | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`         |
| TimeGPT API          | Forecasting engine              | `TIMEGPT_API_URL` (default: api.nixtla.io)                                                       |
| Anthropic (AI SDK)   | AI chat (`/api/chat`)           | `@ai-sdk/anthropic` — streaming via Vercel AI SDK                                               |
| Vercel Sandbox       | Code execution (`/api/sandbox`) | `@vercel/sandbox` — sandboxed code runs                                                          |
| Sentry               | Error tracking                  | `@sentry/nextjs`, tunnel at `/monitoring`, source maps in CI                                     |
| Vercel Analytics     | Page views + Web Vitals         | `@vercel/analytics`, `@vercel/speed-insights` — auto-configured                                  |
| PostHog              | Product analytics               | `posthog-js` — session recording, feature flags, events                                          |
| Google Tag Manager   | Event/conversion tracking       | GTM container `GTM-TBJ64S3X`, fires GA4 events via `dataLayer.push`                             |
| Plausible Analytics  | Privacy-first page analytics    | Custom events via `window.plausible()`, proxied through `/pxy/` to avoid ad-blockers            |
| HubSpot              | CRM + forms                     | `HUBSPOT_API_KEY` — contact events via `/api/hubspot/track`                                     |
| Stripe               | Billing management              | Admin-only: view/delete subscriptions via `/api/admin/users/[id]/stripe`                        |
| Status API           | API health display              | Proxied via `/api/status` → status.nixtla.io                                                    |

---

## Slackbot (`packages/slackbot/`)

Internal Slack bot for querying analytics, database, CRM, and making website changes via PR — all orchestrated by a Claude AI agent.

```mermaid
graph TB
    subgraph Slack
        U[Team Member] -->|@mentions bot| SC[Slack Channel]
    end

    subgraph "Vercel (packages/slackbot)"
        SC -->|Event webhook| NR["/api/slack/events\n(Nitro route)"]
        NR -->|Bolt listeners| AG[Claude Agent\nVercel AI SDK]

        AG -->|tool calls| T1[analytics.ts\nPlausible API]
        AG -->|tool calls| T2[database.ts\nSupabase reads]
        AG -->|tool calls| T3[hubspot.ts\nHubSpot SDK]
        AG -->|tool calls| T4[github.ts\nClaude Code CLI]
        AG -->|tool calls| T5[vercel.ts\nVercel API]

        AG -->|log every action| LOG[logger.ts → Supabase]
    end

    AG -->|result in thread| SC
```

**Tech stack:** Nitro + @slack/bolt + Vercel AI SDK (Claude) + Zod

### Slackbot Structure

```
packages/slackbot/
├── src/
│   ├── agent.ts                # Claude AI agent with tool orchestration
│   ├── api/slack/events.post.ts # Nitro route for Slack webhooks
│   ├── bolt/
│   │   ├── app.ts              # Bolt app initialization
│   │   └── listeners/          # Event (app_mention) + message (DM) handlers
│   ├── lib/
│   │   ├── logger.ts           # Action logging to slackbot_action_logs table
│   │   ├── slack-utils.ts      # Emoji reactions, ack messages, API key masking
│   │   └── supabase.ts         # Supabase client
│   ├── tools/
│   │   ├── analytics.ts        # Plausible V2 API (pages, stats, timeseries, referrers)
│   │   ├── database.ts         # Supabase read-only queries (users, keys, usage, teams)
│   │   ├── hubspot.ts          # HubSpot CRM (contacts, companies, deals)
│   │   ├── github.ts           # PR creation via Claude Code CLI
│   │   └── vercel.ts           # Deployments, build logs, project info
│   └── __tests__/              # 50 tests across 8 files
├── nitro.config.ts
├── vercel.json
└── package.json
```

### Slackbot Data Source Tools

| Tool      | Source               | Capabilities                                                          |
| --------- | -------------------- | --------------------------------------------------------------------- |
| Analytics | Plausible V2 API     | Top pages, aggregate stats, timeseries, referrers, countries, devices |
| Database  | Supabase (read-only) | User count, signups, API keys (masked), usage stats, teams            |
| HubSpot   | @hubspot/api-client  | Contacts, companies, deals search/list                                |
| GitHub    | Claude Code CLI      | PR creation for website changes                                       |
| Vercel    | Vercel REST API      | Deployments, build logs, project config                               |

---

## Security Architecture

### Input Validation

All API routes use centralized validators from `src/shared/lib/validation.ts`:

| Category    | Validators                                                                                                                                            | Used By                     |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Core        | `validateUUID`, `validateRequiredString`, `validatePositiveInt`                                                                                       | All routes with path params |
| Pagination  | `validatePaginationParams`, `validateSearchQuery`, `validateSortParam`, `validateSortOrder`                                                           | Admin user listing          |
| Admin       | `validateTestKeyInput`, `validateAdminKeyCreateInput`, `validateAdminKeyUpdateInput`, `validateStripeDeleteConfirmation`                              | Admin routes                |
| User        | `validateUserKeyCreateInput`, `validateUserKeyUpdateInput`, `validateOnboardInput`                                                                    | Key CRUD, onboarding        |
| Analytics   | `validateAnalyticsPeriod`, `validateUsagePeriod`, `validateLogInput`, `validateHubspotTrackInput`                                                     | Analytics/tracking routes   |
| AI/Forecast | `validateChatInput`, `validatePlaygroundForecastInput`, `validateSandboxInput`, `validateTimegptForecastInput`, `validateTimegptCrossValidationInput` | AI/forecast routes          |

All validators return `string | null` (null = valid, string = error message).

### Content Security Policy (CSP)

- `csp-nonce.ts` leverages Next.js server-only APIs (`cache` and `headers`) to securely generate nonces for inline scripts, preventing XSS and securing the React runtime.

### Rate Limiting

In-memory sliding-window rate limiter (`RateLimiter` class in `src/shared/lib/rate-limiter.ts`) with periodic cleanup every 60 seconds:

| Limiter              | Max Requests | Window | Protected Routes    |
| -------------------- | ------------ | ------ | ------------------- |
| `adminApiLimiter`    | 60/min       | 60s    | `/api/admin/*`      |
| `keysApiLimiter`     | 30/min       | 60s    | `/api/keys/*`       |
| `onboardLimiter`     | 5/min        | 60s    | `/api/user/onboard` |
| `previewAuthLimiter` | 10/min       | 60s    | `/preview-auth`     |
| `logsApiLimiter`     | 30/min       | 60s    | `/api/logs`         |

Rate limiting is enforced in `proxy.ts` before requests reach route handlers.

### Error Boundaries

React error boundaries at four levels prevent error propagation:

- `src/app/error.tsx` — Root catch-all
- `src/app/admin/error.tsx` — Admin panel
- `src/app/dashboard/error.tsx` — Dashboard
- `src/app/(website)/blog/error.tsx` — Blog (within website route group)

### Error & Session Tracking

- `src/shared/components/client-error-tracker.tsx` — Client-side error capture
- `src/shared/components/session-tracker.tsx` — Session lifecycle tracking
- `src/shared/components/posthog-provider.tsx` — PostHog analytics provider
- `src/instrumentation.ts` + `src/instrumentation-client.ts` — Sentry server/client initialization

### Dev Tooling

- **ESLint security plugin** — `eslint-plugin-security` with recommended rules
- **Husky + lint-staged** — Pre-commit hook runs `eslint --fix` on staged files
- **CRON_SECRET** — Required env var for cron job authentication
- **PREVIEW_PASSWORD** — Required env var (throws at startup if missing)

---

## Build & Development

```bash
# Website
bun run dev          # Dev server (Turbopack) — fetches docs first
bun run build        # Production build — fetches + prerenders docs first
bun run test:vitest  # Unit tests with Istanbul coverage
bun run lint         # ESLint

# Slackbot
cd packages/slackbot && bun run dev    # Start slackbot dev server
cd packages/slackbot && bun run build  # Build for production (Nitro)
cd packages/slackbot && bun run test   # Run slackbot tests (50 tests)
```

**Test stack:** Vitest 4 + @testing-library/react + jsdom environment
**Coverage provider:** Istanbul (`@vitest/coverage-istanbul`)
**Monorepo:** Bun workspaces (`packages/*`)
**Package manager:** Bun (never npm or yarn)

### Test Structure

```
src/__tests__/
├── setup.ts                    # Global test setup (jsdom env)
├── utils.test.ts               # General utility tests
├── middleware.test.ts           # Middleware (proxy.ts) tests
├── preview-auth.test.ts         # Preview auth HMAC token + server action tests
├── docs-navigation.test.ts      # Documentation nav tests
├── mdx-preprocessor.test.ts     # MDX preprocessing tests
├── theme-consistency.test.ts    # Theme token consistency tests
├── analytics-coverage.test.ts   # Analytics coverage tests
├── asset-integrity.test.ts      # Asset integrity checks
├── accessibility/               # a11y audit tests
├── api/                         # API route handler tests (admin, timegpt, user, team)
├── components/                  # React component tests (dashboard)
├── hooks/                       # Custom hook tests
├── lib/                         # Library utility tests
├── security/                    # Security-focused tests
└── utils/                       # Utility function tests
```

### Coverage Thresholds

| Metric     | Minimum |
| ---------- | ------- |
| Lines      | 95%     |
| Functions  | 95%     |
| Branches   | 95%     |
| Statements | 95%     |

**Excluded from coverage** (require integration tests or server-side context):
- Supabase-dependent hooks (`use-dashboard-data.ts`, `use-api-status.ts`)
- Server-side API routes (`/api/admin/**`, `/api/cron/**`, `/api/hubspot/**`, `/api/logs/**`, `/api/playground/**`)
- CSP nonce generation (`csp-nonce.ts` — Next.js server-only APIs)
- Analytics side-effects (`analytics.ts`)
- Validation module (`validation.ts` — tested indirectly via API route tests)
- Vercel Sandbox wrapper (`vercel-sandbox.ts` — requires OIDC auth)
