"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";

interface VisitorsChartProps {
  data: Array<{ time: string; visitors: number; pageviews: number }>;
  period: string;
}

const chartConfig = {
  visitors: {
    label: "Visitors",
    color: "var(--chart-1)",
  },
  pageviews: {
    label: "Pageviews",
    color: "var(--chart-2)",
  },
};

function formatTimeLabel(time: string, period: string): string {
  if (period === "day") {
    // "2026-02-27 14:00:00" → "2pm"
    const match = time.match(/(\d{2}):\d{2}:\d{2}/);
    if (match) {
      const hour = parseInt(match[1]);
      if (hour === 0) return "12am";
      if (hour === 12) return "12pm";
      return hour > 12 ? `${hour - 12}pm` : `${hour}am`;
    }
    return time;
  }
  // "2026-02-20" → "Feb 20"
  const d = new Date(time + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function VisitorsChart({ data, period }: VisitorsChartProps) {
  return (
    <div className="analytics-card">
      <h3 className="section-label">Visitors Over Time</h3>
      <ChartContainer config={chartConfig} className="h-[280px] w-full">
        <AreaChart data={data} accessibilityLayer>
          <defs>
            <linearGradient id="fillVisitors" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--color-visitors)"
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor="var(--color-visitors)"
                stopOpacity={0}
              />
            </linearGradient>
            <linearGradient id="fillPageviews" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--color-pageviews)"
                stopOpacity={0.2}
              />
              <stop
                offset="95%"
                stopColor="var(--color-pageviews)"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="time"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(v) => formatTimeLabel(v, period)}
            interval="preserveStartEnd"
            minTickGap={40}
          />
          <YAxis tickLine={false} axisLine={false} width={48} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(v) => formatTimeLabel(String(v), period)}
              />
            }
          />
          <Area
            dataKey="pageviews"
            type="monotone"
            fill="url(#fillPageviews)"
            stroke="var(--color-pageviews)"
            strokeWidth={1.5}
          />
          <Area
            dataKey="visitors"
            type="monotone"
            fill="url(#fillVisitors)"
            stroke="var(--color-visitors)"
            strokeWidth={2}
          />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}
