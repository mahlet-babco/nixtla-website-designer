# Admin Panel & Nav Fixes Design

**Date:** 2026-02-27
**Status:** Approved

## Overview

Two workstreams: (A) dashboard nav styling tweaks, (B) a full admin panel at `/admin` for managing users and rate limits.

---

## A. Nav Styling

### A1. Darker hover on nav items
Change all sidebar nav item hovers from `hover:bg-muted` to `hover:bg-muted-foreground/10` for a slightly more visible highlight.

### A2. Same hover color on "API calls" usage widget
Apply the same `hover:bg-muted-foreground/10` to the usage progress bar button in the sidebar footer.

### A3. Wider sidebar
Increase sidebar width from `18rem` (288px) to `20rem` (320px) in `sidebar.jsx`.

---

## B. Admin Panel

### B1. @nixtla.io restriction
Already implemented via `AdminGate.tsx`. No changes needed.

### B2. Login redirect to `/admin`
`LoginForm.tsx` currently hardcodes redirect to `/dashboard`. Fix: detect if the current URL path starts with `/admin` and redirect back to `/admin` after login instead of `/dashboard`. Pure client-side change.

### B3. Independent admin sidebar
New `AdminSidebar.tsx` component. Reuses the same `Sidebar` UI primitives but with its own link list (just "Users" for now). The admin layout (`/admin/layout.tsx`) uses `AdminSidebar` instead of `DashboardSidebar`.

### B4. Users page
**Route:** `/admin/users/page.tsx` (replaces current admin sub-pages)

**API:** `GET /api/admin/users` — server-side paginated, sortable, filterable.
- Query params: `page`, `limit`, `sort`, `order`, `search`
- Joins `users` with `users_teams` and `teams` to include rate limit info
- Returns `{ users: [...], total: number }`

**UI:** Table with columns: Email, Name, Company, Created At.
- Click column headers to sort
- Top-right search input with debounced live filtering (email/name/company)
- Pagination controls at bottom (prev/next + page count)

### B5. User detail modal
**Size:** Same as the "Get Started" video modal — `max-w-[90vw] sm:max-w-[90vw] max-h-[90vh]`.

**Layout:** Two-panel:
- **Left panel** (~220px): Avatar (with initials fallback), full name, email, sub-nav links
- **Right panel**: Content area for the active sub-page

Only one sub-nav link for now: "Usage Limits" (active by default).

### B6. Usage limits form
Two number inputs:
- `rate_limit_month` (monthly API call limit)
- `rate_limit_minute` (per-minute rate limit)

Save button calls `PATCH /api/admin/users/[id]/rate-limits` which updates the user's team directly.

### B7. Auto-expiring rate limit overrides

**New DB table:** `rate_limit_overrides`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| team_id | uuid | FK to teams.id |
| temporary_limit | integer | The limit to apply now |
| revert_limit | integer | The limit to revert to after expiry |
| expires_at | timestamptz | When to revert |
| created_at | timestamptz | Audit |
| created_by | text | Admin email who created it |
| applied | boolean | Has the revert been executed |

**UI:** Below the manual rate limit inputs, a collapsible "Schedule temporary override" section:
- Temporary limit (number input)
- Revert-to limit (number input)
- Expiry date (date picker)
- Summary label: "Set to **10,000**/month until **Mar 31**, then revert to **0**"

When saved:
1. Immediately update team's `rate_limit_month` to `temporary_limit`
2. Insert a row into `rate_limit_overrides`

**Vercel Cron:** `GET /api/cron/rate-limit-revert`
- Secured with `CRON_SECRET` env var
- Runs daily at midnight UTC
- Queries overrides where `expires_at <= now() AND applied = false`
- Updates each team's `rate_limit_month` to `revert_limit`
- Marks override as `applied = true`

**vercel.json:** `{ "crons": [{ "path": "/api/cron/rate-limit-revert", "schedule": "0 0 * * *" }] }`

---

## Files changed / created

### Modified:
- `src/components/dashboard/DashboardSidebar.tsx` — hover colors
- `src/components/ui/sidebar.jsx` — width increase
- `src/components/dashboard/LoginForm.tsx` — admin redirect logic

### Created:
- `src/components/admin/AdminSidebar.tsx`
- `src/app/admin/layout.tsx` (updated to use AdminSidebar)
- `src/app/admin/page.tsx` (redirect to /admin/users)
- `src/app/admin/users/page.tsx`
- `src/components/admin/UsersTable.tsx`
- `src/components/admin/UserDetailModal.tsx`
- `src/components/admin/RateLimitForm.tsx`
- `src/app/api/admin/users/route.ts`
- `src/app/api/admin/users/[id]/rate-limits/route.ts`
- `src/app/api/cron/rate-limit-revert/route.ts`
- Supabase migration for `rate_limit_overrides` table
