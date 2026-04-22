export interface AnalyticsData {
  aggregate: number[]; // [visitors, visits, pageviews, bounce_rate, visit_duration, views_per_visit]
  timeseries: Array<{ time: string; visitors: number; pageviews: number }>;
  pages: Array<{ page: string; visitors: number; pageviews: number }>;
  sources: Array<{ source: string; visitors: number }>;
  countries: Array<{ country: string; visitors: number }>;
  browsers: Array<{ browser: string; visitors: number }>;
  devices: Array<{ device: string; visitors: number }>;
  events: Array<{ name: string; visitors: number; count: number }>;
  segments: {
    nixtlaverse: number;
    dashboard: number;
    docs: number;
    other: number;
  };
  callsBooked: {
    total: number;
    timeseries: Array<{ time: string; count: number }>;
  };
}

export type Period = "day" | "7d" | "30d" | "3mo";

export const PERIOD_OPTIONS: Array<{ value: Period; label: string }> = [
  { value: "day", label: "Today" },
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "3mo", label: "Quarter" },
];
