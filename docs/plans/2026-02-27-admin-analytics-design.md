# Admin Analytics Dashboard + Call Booked Tracking

**Date:** 2026-02-27
**Status:** Approved

## Overview

Add an analytics dashboard page to the admin panel that displays site-wide traffic and engagement data from Plausible Analytics, plus a dedicated "Calls Booked" section. Also instrument the book-a-call form to track submissions to HubSpot's Events API alongside existing analytics destinations.

## Architecture

```mermaid
graph TD
    A[Admin Analytics Page] -->|GET ?period=day,7d,30d,3mo| B[/api/admin/analytics]
    B -->|7 parallel queries| C[Plausible Stats API v2]
    B -->|calls booked query| D[Supabase logs table]

    E[Book-a-Call Form] -->|onFormSubmitted| F[track call_booked]
    F -->|1| G[GTM dataLayer / GA4]
    F -->|2| H[window.plausible]
    F -->|3| I[POST /api/logs]
    E -->|onFormSubmitted| J[POST /api/hubspot/track]
    J -->|POST events/v3/send| K[HubSpot API]
```

## 1. Analytics Page (`/admin/analytics`)

### Period Selector
Top of page, controls all sections. Maps to Plausible date ranges:

| UI Label | `date_range` | Time dimension |
|----------|-------------|----------------|
| Today    | `"day"`     | `time:hour`    |
| 7 Days   | `"7d"`      | `time:day`     |
| 30 Days  | `"30d"`     | `time:day`     |
| Quarter  | `"3mo"`     | `time:week`    |

### Sections (top to bottom)

1. **KPI Cards Row** — 6 cards: Visitors, Visits, Pageviews, Bounce Rate, Avg Duration, Views/Visit
2. **Visitors Over Time** — shadcn AreaChart (visitors + pageviews, two areas)
3. **Calls Booked Over Time** — shadcn BarChart showing `call_booked` events from Supabase logs, grouped by the same time dimension as the main chart. Shows total count as a KPI badge.
4. **Two-column: Top Pages + Top Sources** — shadcn horizontal BarCharts
5. **Two-column: Countries list + Devices donut / Browsers bars**
6. **Custom Events Table** — All tracked events ranked by count

### Charts
All use shadcn chart components: `ChartContainer`, `ChartTooltip`, `ChartTooltipContent` from `@/components/ui/chart`, with Recharts primitives (`AreaChart`, `BarChart`, `PieChart`, etc.).

## 2. API Route (`/api/admin/analytics`)

Server-side route. Accepts `?period=day|7d|30d|3mo`.

Makes requests in parallel:
- 7 Plausible queries (aggregate, timeseries, pages, sources, countries, browsers, devices, custom events)
- 1 Supabase query for `call_booked` events from logs table

Returns all data in one JSON response. Plausible API key stays server-side via `PLAUSIBLE_API_KEY` env var.

## 3. "Call Booked" Tracking

### Client-side (book-a-call form `onFormSubmitted`)
- `track({ event: "call_booked", properties: { ... } })` — fires to GTM, Plausible, Supabase logs
- `POST /api/hubspot/track` — fires to HubSpot Events API with contact email

### HubSpot API Route (`/api/hubspot/track`)
- `POST https://api.hubapi.com/events/v3/send`
- Auth: `Bearer $HUBSPOT_ACCESS_TOKEN`
- Body: `{ eventName: "pe45906594_call_booked", email, properties }`
- Token stays server-side via `HUBSPOT_ACCESS_TOKEN` env var

## 4. Sidebar Update

Add "Analytics" nav item with `BarChart3` icon to `AdminSidebar` NAV_ITEMS, below "Users".

## 5. Environment Variables

```
PLAUSIBLE_API_KEY=<key>
HUBSPOT_ACCESS_TOKEN=<token>
```

## 6. Files to Create/Modify

### New files:
- `src/app/admin/analytics/page.tsx` — Analytics page
- `src/components/admin/analytics/` — Chart section components
- `src/app/api/admin/analytics/route.ts` — Plausible + logs aggregation API
- `src/app/api/hubspot/track/route.ts` — HubSpot event forwarding API

### Modified files:
- `src/components/admin/AdminSidebar.tsx` — Add Analytics nav item
- `src/app/book-a-call/Client.tsx` — Add `call_booked` tracking + HubSpot API call
- `.env.local` — Add PLAUSIBLE_API_KEY and HUBSPOT_ACCESS_TOKEN
- `src/lib/analytics.ts` — Add `call_booked` to well-known events
