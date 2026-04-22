# Admin Analytics — Implementation Plan

**Design doc:** `2026-02-27-admin-analytics-design.md`

## Tasks

### 1. Environment variables + sidebar
- Add `PLAUSIBLE_API_KEY` and `HUBSPOT_ACCESS_TOKEN` to `.env.local`
- Add "Analytics" nav item to `AdminSidebar.tsx`
- Add `call_booked` to well-known events in `analytics.ts`

### 2. API route: `/api/admin/analytics`
- Accept `?period=day|7d|30d|3mo`
- Make 8 parallel requests (7 Plausible + 1 Supabase logs for call_booked)
- Map period to Plausible date_range and time dimension
- Return typed JSON response

### 3. API route: `/api/hubspot/track`
- POST endpoint accepting `{ eventName, email, properties }`
- Forward to HubSpot Events API v3
- Keep token server-side

### 4. Analytics page + chart components
- `src/app/admin/analytics/page.tsx` — Client page with period selector, fetches data
- KPI cards component
- Visitors over time — shadcn AreaChart
- Calls booked over time — shadcn BarChart + KPI badge
- Top pages — shadcn horizontal BarChart
- Top sources — shadcn horizontal BarChart
- Countries — ranked list
- Devices — shadcn PieChart (donut)
- Browsers — small bar list
- Custom events — table

### 5. Book-a-call tracking update
- Update `onFormSubmitted` to fire `track({ event: "call_booked" })`
- Also POST to `/api/hubspot/track` with contact email

### 6. Build & verify
