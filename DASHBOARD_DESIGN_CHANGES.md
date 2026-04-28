# Dashboard Design Changes — Port Instructions

This document describes all visual and UX changes made to the Nixtla dashboard UI during the design session. Each section lists the file to update, what changed, and the full replacement code.

---

## Instructions for Claude Code

You are porting dashboard UI design changes from a design prototype into the real codebase. Follow each section below in order. For each file:

1. Read the existing file first
2. Apply ONLY the changes described — do not change business logic, API calls, auth, or data fetching
3. Preserve all existing imports, hooks, and functionality
4. Match the design system conventions: `font-dot-gothic` for display headings, `eyebrow-sm` for section labels, `NeueMontreal` for body, `Supply` for badges/tags

---

## 1. `src/shared/components/ui/sidebar.tsx`

**Change:** `SidebarProvider` wrapper changed from `min-h-svh` to `h-svh`

This is critical — it prevents the body from scrolling and enables internal `overflow-hidden`/`overflow-y-auto` layouts to work correctly across all dashboard pages.

**Find:**
```tsx
className={cn(
  "group/sidebar-wrapper flex min-h-svh w-full ...
```
**Replace `min-h-svh` with `h-svh`.**

---

## 2. `next.config.mjs` — CSP Headers

**Change:** Added `https://randomuser.me` to `img-src` in BOTH CSP header blocks (docs routes and main routes).

In the `img-src` directive in both header blocks, add `https://randomuser.me` if not already present.

---

## 3. `src/modules/dashboard/usage-chart.tsx`

**Full replacement:**

```tsx
"use client";

import { Bar, BarChart, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";

type UsagePeriod = "hourly" | "daily" | "weekly" | "monthly" | "yearly";

interface UsageChartProps {
  data: Array<{ date: string; count: number }>;
  period?: UsagePeriod;
}

const chartConfig = {
  count: {
    label: "API Calls",
    color: "var(--chart-1)",
  },
};

function getEmptyStateData(period: UsagePeriod): Array<{ date: string; count: number }> {
  const now = new Date();
  const result: Array<{ date: string; count: number }> = [];

  switch (period) {
    case "hourly":
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(d.getHours() - i, 0, 0, 0);
        result.push({ date: d.toISOString().slice(0, 13) + ":00", count: 0 });
      }
      break;
    case "daily":
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        result.push({ date: d.toISOString().split("T")[0], count: 0 });
      }
      break;
    case "weekly":
      for (let i = 7; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i * 7);
        const year = d.getFullYear();
        const startOfYear = new Date(year, 0, 1);
        const weekNum = Math.ceil(
          ((d.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
        );
        result.push({ date: `${year}-W${String(weekNum).padStart(2, "0")}`, count: 0 });
      }
      break;
    case "monthly":
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now);
        d.setMonth(d.getMonth() - i);
        result.push({
          date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
          count: 0,
        });
      }
      break;
    case "yearly":
      for (let i = 4; i >= 0; i--) {
        result.push({ date: String(now.getFullYear() - i), count: 0 });
      }
      break;
  }
  return result;
}

function formatTick(value: string, period: UsagePeriod): string {
  switch (period) {
    case "hourly": {
      const timePart = value.split("T")[1];
      return timePart ?? value;
    }
    case "daily": {
      const d = new Date(value + "T00:00:00");
      const month = d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
      return `${month} ${d.getDate()}`;
    }
    case "weekly": {
      const [year, week] = value.split("-");
      const weekNum = parseInt(week?.replace("W", "") ?? "1", 10);
      const jan1 = new Date(Number(year), 0, 1);
      const startDay = new Date(jan1.getTime() + (weekNum - 1) * 7 * 86400000);
      const month = startDay.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
      return `${month} ${startDay.getDate()}`;
    }
    case "monthly": {
      const [year, month] = value.split("-");
      const d = new Date(Number(year), Number(month) - 1, 1);
      const mon = d.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
      return `${mon} ${year}`;
    }
    case "yearly": {
      return value;
    }
  }
}

function formatTooltipLabel(value: string, period: UsagePeriod): string {
  switch (period) {
    case "hourly": {
      const [datePart, timePart] = value.split("T");
      const d = new Date(datePart + "T00:00:00");
      const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return `${dateStr}, ${timePart}`;
    }
    case "daily": {
      const d = new Date(value + "T00:00:00");
      return d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
    case "weekly": {
      const [year, week] = value.split("-");
      return `Week ${week?.replace("W", "")}, ${year}`;
    }
    case "monthly": {
      const [year, month] = value.split("-");
      const d = new Date(Number(year), Number(month) - 1, 1);
      return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }
    case "yearly": {
      return value;
    }
  }
}

const X_AXIS_LABELS: Record<UsagePeriod, string> = {
  hourly: "Hour",
  daily: "Day",
  weekly: "Week",
  monthly: "Month",
  yearly: "Year",
};

export function UsageChart({ data, period = "daily" }: UsageChartProps) {
  const isEmpty = !data || data.length === 0;
  const displayData = isEmpty ? getEmptyStateData(period) : data;

  const tickInterval = (() => {
    const len = displayData?.length ?? 0;
    if (period === "hourly" && len > 12) return 1;
    if (period === "weekly" && len > 8) return 1;
    if (period === "monthly" && len > 6) return 1;
    return 0;
  })();

  return (
    <ChartContainer config={chartConfig} className="h-full w-full">
      <BarChart
        data={displayData}
        accessibilityLayer
        margin={{ top: 10, right: 10, bottom: 25, left: 0 }}
        barCategoryGap={0}
      >
        <defs>
          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#433E6F" stopOpacity={0.75} />
            <stop offset="100%" stopColor="#433E6F" stopOpacity={0.15} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#e2dfd9" strokeOpacity={1} />
        <XAxis
          dataKey="date"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          interval={tickInterval}
          tickFormatter={(value: string) => formatTick(value, period)}
          tick={{ fontFamily: "Supply", fontSize: 10, fill: "#888", fontWeight: 400 }}
          label={{
            value: X_AXIS_LABELS[period],
            position: "insideBottom",
            offset: -10,
            style: {
              textAnchor: "middle",
              fontSize: 10,
              fill: "#888",
              fontFamily: "Supply",
              fontWeight: 400,
              textTransform: "uppercase",
            },
          }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          domain={isEmpty ? [0, 9] : ["auto", "auto"]}
          ticks={isEmpty ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : undefined}
          tickCount={isEmpty ? undefined : 10}
          tick={{ fontFamily: "Supply", fontSize: 10, fill: "#888", fontWeight: 400 }}
          label={{
            value: "USAGE (CALLS)",
            angle: -90,
            position: "insideLeft",
            offset: 10,
            style: {
              textAnchor: "middle",
              fontSize: 10,
              fill: "#888",
              fontFamily: "Supply",
              fontWeight: 400,
            },
          }}
          width={80}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(value) => formatTooltipLabel(String(value), period)}
            />
          }
        />
        <Bar dataKey="count" fill="url(#barGradient)" radius={0} stroke="#433E6F" strokeWidth={1} />
      </BarChart>
    </ChartContainer>
  );
}
```

**Key design changes:**
- Histogram-style touching bars: `barCategoryGap={0}`
- Gradient fill: `#433E6F` top (75% opacity) → `#433E6F` bottom (15% opacity)
- Bar stroke: `#433E6F`, `strokeWidth={1}`
- All axis tick fonts: `fontFamily: "Supply"`, uppercase
- Tick formats: daily → "APR 10", weekly → week start date, monthly → "APR 2026", yearly → "2026"

---

## 4. `src/app/dashboard/usage/page.tsx`

**Key design changes:**
- Progress bar color: `#8A94D4` (was default)
- Layout: `flex flex-col flex-1 min-h-0 overflow-hidden` — fills viewport, no body scroll
- Two stat cards side-by-side (Monthly Usage 344px wide, Rate Limit 222px wide), NO gap between them, both 105px tall
- Period toggles (DAILY/WEEKLY/MONTHLY/YEARLY) in top-right of "My Usage" section
- Chart fills remaining height with `flex-1 min-h-0`
- Demo mode toggle (dev only) to show filled vs empty state

See the full file in: `src/app/dashboard/usage/page.tsx` in the design repo.

---

## 5. `src/app/dashboard/account/page.tsx`

**Key design changes:**
- Profile photo: 160×160px square (no border-radius)
- Profile row: `alignItems: "center"` (vertically centered)
- Name: 32px NeueMontreal, weight 400
- Email: 16px DotGothic16 font (`font-dot-gothic`), same color as name (`text-foreground`)
- User tag: Supply font, uppercase, `#5b6fc4` background
- Form inputs: label above each field (eyebrow-sm label + bordered input box)
- DELETE ACCOUNT button: red (`#dc2626`), Supply uppercase
- Page heading: `font-dot-gothic` 38px

---

## 6. `src/app/dashboard/team/page.tsx`

**Key design changes:**

**Role badge colors:**
- `owner` / `admin`: background `#433E6F`, text white
- `member`: background `#b8bfe8`, text `#433E6F`
- `viewer`: background `#8A94D4`, text white

**Grid view (default):**
- `repeat(4, 1fr)` grid, `gap: 0` — no gaps between cards
- Card photo: 245px tall, full-width, `objectPosition: "center top"`
- Card body: name (NeueMontreal 500 weight), email (DotGothic16 14px), black divider, role badge + trash icon
- `bg-canvas` on card and card body

**List view:**
- Name: NeueMontreal 500 weight
- Email: NeueMontreal 400 weight, 14px, `text-foreground`
- Avatar: 28px square with initials fallback

**Demo members** (for dev/demo mode):
```ts
const DEMO_MEMBERS = [
  { user_id: "demo-1", name: "Alex Morgan", email: "alex.morgan@techmail.com", role: "admin", avatar: "https://randomuser.me/api/portraits/women/44.jpg" },
  { user_id: "demo-2", name: "Sam Chen", email: "sam.chen@techmail.com", role: "member", avatar: "https://randomuser.me/api/portraits/men/32.jpg" },
  { user_id: "demo-3", name: "Jordan Lee", email: "jordan.lee@techmail.com", role: "member", avatar: "https://randomuser.me/api/portraits/women/68.jpg" },
  { user_id: "demo-4", name: "Marcus Reid", email: "marcus.reid@techmail.com", role: "viewer", avatar: "https://randomuser.me/api/portraits/men/75.jpg" },
];
```

---

## 7. `src/modules/dashboard/dashboard-sidebar.tsx`

**Key design changes:**

**ScrambleText on nav items** (top 4 only — API KEYS, PRICING & BILLING, PLAYGROUND, USAGE):

1. Import `ScrambleText` from `@/shared/hooks/use-scramble`
2. Add state: `const [hoveredNav, setHoveredNav] = useState<string | null>(null);`
3. On each nav `<Link>`:
   ```tsx
   onMouseEnter={() => setHoveredNav(item.href)}
   onMouseLeave={() => setHoveredNav(null)}
   ```
4. Replace the label text with:
   ```tsx
   <ScrambleText text={item.label} isActive={hoveredNav === item.href} />
   ```

**Black divider between nav and Learn More:**
```tsx
<div style={{ height: "1px", backgroundColor: "#222121", margin: "13px 12px" }} />
```

**Nav item height:** `h-[29px]`

**Sidebar right border:** `"--sidebar-border": "#e2dfd9"` (gray, not black)

**Welcome video** (after first login): shown via `WelcomeVideoModal` in `auth-gate.tsx` — do NOT show the onboarding profile form after video; the form is only shown when `needsProfile` is true (user has no name in DB).

---

## 8. `src/modules/dashboard/auth-gate.tsx`

**Key design change:** Remove the "Welcome to Nixtla" onboarding profile form modal that appears right after signup. Instead show a welcome video modal.

- In `DevAuthGate`: after first login, show `WelcomeVideoModal` (YouTube embed), not `OnboardingModal`
- In `AuthGateInner`: keep `OnboardingModal` only when `needsProfile === true` (user genuinely has no name in DB)
- `setNeedsProfile` must be declared as state: `const [needsProfile, setNeedsProfile] = useState(false);`

---

## 9. `src/app/dashboard/playground/page.tsx`

**Key design changes:**

**Page heading style** — match other dashboard pages:
```tsx
<p className="eyebrow-sm text-ink-muted mb-[30px]">TIME SERIES PLAYGROUND</p>
<h1 className="font-dot-gothic leading-none" style={{ fontSize: "38px", marginBottom: "16px" }}>
  Playground
</h1>
```

**Demo forecast result view** — when user clicks "GENERATE FORECAST":
- After 1.5s delay, show a full-width forecast result view replacing the two-column form
- Series tabs (DE / FR / NP / BE) on the **right side** of the header row
- Selected tab: black background, white text
- Unselected tabs: bordered, transparent
- "DOWNLOAD FORECAST" and "GENERATE NEW FORECAST" buttons in header row
- Full-width `BlogPostCharts` chart filling remaining height
- "GENERATE NEW FORECAST" resets back to form view

**Series tab layout:**
```tsx
<div style={{ display: "flex", gap: 0 }}>
  {DEMO_SERIES.map((s) => (
    <button
      key={s}
      onClick={() => setSelectedSeries(s)}
      style={{
        padding: "6px 16px",
        fontFamily: "Supply",
        fontSize: "12px",
        border: "1px solid #222121",
        background: selectedSeries === s ? "#222121" : "transparent",
        color: selectedSeries === s ? "white" : "var(--foreground)",
        cursor: "pointer",
        marginLeft: s === DEMO_SERIES[0] ? 0 : -1,
      }}
    >
      {s}
    </button>
  ))}
</div>
```

---

## 10. `src/app/sitemap.ts`

**Change:** Guard against missing `NEXT_PUBLIC_BLOG_URL` env var to prevent build timeouts.

Add this as the first line inside `getBlogSlugs()`:
```ts
if (!process.env.NEXT_PUBLIC_BLOG_URL) return [];
```

---

## Summary of Env Vars Needed

| Variable | Value | Purpose |
|---|---|---|
| `NEXT_PUBLIC_DEV_BYPASS_AUTH` | `true` | Enables dev login bypass and demo mode toggles |
| `PREVIEW_PASSWORD` | (any string) | Password for preview deployments |
| `NEXT_PUBLIC_BLOG_URL` | (blog URL) | Required for sitemap; leave unset to skip |

---

## Design Token Reference

| Use case | Class/value |
|---|---|
| Display headings | `font-dot-gothic` |
| Section eyebrow labels | `eyebrow-sm text-ink-muted` |
| Body text | `font-sans` (NeueMontreal) |
| Badges/tags/buttons | `font-supply` (Supply, auto-uppercased) |
| Brand purple (deep) | `#433E6F` |
| Brand periwinkle | `#8A94D4` |
| Brand light periwinkle | `#b8bfe8` |
| Black divider lines | `height: "1px", backgroundColor: "#222121"` |
| Border color | `#e2dfd9` |
| Page padding | `15px 30px 30px 30px` |
| Eyebrow → heading gap | `mb-[30px]` after eyebrow |
| Heading → description gap | `marginBottom: "16px"` |
