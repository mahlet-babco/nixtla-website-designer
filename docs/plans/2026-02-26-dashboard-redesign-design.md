# Dashboard Redesign — Design Document

**Date:** 2026-02-26
**Status:** Approved
**Goal:** Rebuild the dashboard to match all features from the old yolotl dashboard, using the new OTP auth, new styling, and removing Stripe entirely.

---

## Overview

The Nixtla dashboard needs to be updated from placeholder pages to fully functional features. The old dashboard (yolotl, Python/HTMX) serves as the feature reference. The new dashboard uses Next.js 16 App Router, shadcn/ui, Supabase, and TailwindCSS v4.

### Key Constraints

- **Keep**: OTP auth, new styling, existing Supabase schema
- **Remove**: All Stripe integration
- **New**: Free tier (50 calls/month) for new signups, existing customers keep their limits
- **DB**: Tables already exist (`users`, `teams`, `users_teams`, `keys`, `requests`, views)

---

## Architecture

```mermaid
graph TB
    subgraph "Client (Browser)"
        A[Dashboard Pages] --> B[Supabase Client]
        A --> C[Next.js API Routes]
    end

    subgraph "Server (Next.js)"
        C --> D[Supabase Service Role]
    end

    subgraph "Supabase"
        B --> E[(PostgreSQL)]
        D --> E
        E --> F[RLS Policies]
        E --> G[Views: auth_info, usage, etc.]
    end

    subgraph "External"
        C --> H[TimeGPT API]
    end
```

### Data Access Strategy

**Direct Supabase Client (RLS-protected reads/updates):**
- User profile (read/update own `users` row)
- Team list (`users_teams` + `teams`)
- Team API keys (`keys` table, truncated on client)
- Usage stats (`requests_with_team_and_key`, `requests_per_team_current_month`)
- Team members (`users_teams` + `users`)

**Next.js API Routes (security-sensitive operations):**
- `POST /api/keys` — Generate API key (server generates `nixak-` + 80 random chars)
- `DELETE /api/keys/[id]` — Deactivate API key
- `POST /api/user/onboard` — Create user + personal team on first sign-in
- `POST /api/playground/forecast` — Proxy forecast to TimeGPT API

---

## New User Onboarding Flow

```mermaid
sequenceDiagram
    participant U as User
    participant A as Auth (OTP/OAuth)
    participant D as Dashboard
    participant API as /api/user/onboard
    participant DB as Supabase DB

    U->>A: Sign in with email OTP or OAuth
    A->>D: Redirect to /dashboard
    D->>DB: Check if user exists in `users` table
    alt User exists
        D->>D: Load teams, redirect to /dashboard/api-keys
    else User is new
        D->>API: POST /api/user/onboard
        API->>DB: INSERT into `users`
        API->>DB: INSERT into `teams` (name: "Personal", rate_limit_month: 50)
        API->>DB: INSERT into `users_teams`
        API->>D: Return user + team data
        D->>D: Redirect to /dashboard/api-keys
    end
```

---

## Page Designs

### 1. API Keys Page (`/dashboard/api-keys`)

**Features:**
- List all API keys for the current team (truncated display: `nixak-a1b2...xyz789`)
- "Create Key" button triggers key generation via API route
- **Create Key Modal**: Shows full key once with warning, copy-to-clipboard with "Copied!" feedback
- **Delete Confirmation**: AlertDialog before deactivating a key
- Usage progress bar at bottom: `12 / 50 calls this month`

**Data Sources:**
- `keys` table (via Supabase client, RLS scoped to team)
- `requests_per_team_current_month` view (usage summary)

### 2. Usage Page (`/dashboard/usage`)

**Features:**
- Summary cards: Monthly usage (current/max), Per-minute rate
- Time period tabs: Daily, Weekly, Monthly, Yearly
- shadcn Bar Chart showing API calls over time
- Data from `requests_with_team_and_key` view aggregated by period

### 3. Playground Page (`/dashboard/playground`)

**Features:**
- API Key selector (dropdown of user's active keys)
- Model selector: `timegpt-1`, `timegpt-1-long-horizon`
- Forecast horizon input (numeric)
- Loss function selector: `default`, `mae`, `mse`, `rmse`, `mape`, `smape`
- Historical data file upload (CSV)
- Future data file upload (optional CSV)
- "Generate Forecast" button
- shadcn Line Chart for forecast visualization
- "Download Results" button

**Data Flow:**
- Client uploads CSV → sends to `/api/playground/forecast`
- API route calls TimeGPT API with user's selected key
- Returns forecast data → displayed in chart

### 4. Pricing & Billing Page (`/dashboard/pricing-billing`)

**Features:**
- Current plan display (Free Tier: 50 calls/month, or existing customer's plan)
- Usage progress bar
- "Contact Sales" CTA for upgrades
- No Stripe components

**Logic:**
- Read `team.rate_limit_month` from DB
- If rate_limit_month == 50 → show "Free Tier"
- If rate_limit_month > 50 → show "Custom Plan" with their limit
- Usage from `requests_per_team_current_month`

### 5. Account Page (`/dashboard/account`)

**Features:**
- Profile form: Full Name, Email (read-only), Company, Job Position, Intended Use
- "Save Changes" button (updates `users` table via Supabase client)
- Danger Zone: "Delete Account" button with confirmation

### 6. Team Page (`/dashboard/team`)

**Features:**
- List team members with name, email, role
- Read-only for new personal-workspace users
- Existing team customers see their full team roster

---

## Component Inventory

### New Components Needed

| Component | Type | Location |
|-----------|------|----------|
| `ApiKeysPage` | Client | `src/app/dashboard/api-keys/page.tsx` |
| `CreateKeyDialog` | Client | `src/components/dashboard/CreateKeyDialog.tsx` |
| `DeleteKeyDialog` | Client | `src/components/dashboard/DeleteKeyDialog.tsx` |
| `UsagePage` | Client | `src/app/dashboard/usage/page.tsx` |
| `UsageChart` | Client | `src/components/dashboard/UsageChart.tsx` |
| `PlaygroundPage` | Client | `src/app/dashboard/playground/page.tsx` |
| `ForecastChart` | Client | `src/components/dashboard/ForecastChart.tsx` |
| `PricingPage` | Server | `src/app/dashboard/pricing-billing/page.tsx` |
| `AccountPage` | Client | `src/app/dashboard/account/page.tsx` |
| `TeamPage` | Client | `src/app/dashboard/team/page.tsx` |
| `UsageProgressBar` | Client | `src/components/dashboard/UsageProgressBar.tsx` |

### Existing shadcn/ui Components to Use

- `Dialog` — Create key modal
- `AlertDialog` — Delete confirmation
- `Button` — All actions
- `Input` — Form fields
- `Select` — Dropdowns
- `Tabs` — Usage time period selector
- `Badge` — Key status
- `Avatar` — Team member avatars
- `Skeleton` — Loading states
- `Tooltip` — Help text
- shadcn Charts — Bar chart (usage), Line chart (forecast)

### New shadcn Components to Install

- `chart` — For usage and playground charts
- `progress` — For usage progress bars
- `alert-dialog` — For delete confirmations
- `label` — For form fields
- `card` — For summary cards

---

## API Key Generation

```
Format: nixak-{80 random alphanumeric characters}
Example: nixak-a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k7l8
```

Generated server-side using `crypto.randomBytes()` in the Next.js API route.

---

## Testing Strategy

- **Unit tests** for each API route (key generation, onboarding, forecast proxy)
- **Component tests** for each dashboard page (render, interactions, loading states)
- **Integration tests** for key creation flow (create → modal → copy → list updates)
- All tests use Vitest with mocked Supabase client
