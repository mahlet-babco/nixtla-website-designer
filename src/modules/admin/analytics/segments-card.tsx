"use client";

import { Bar, BarChart, XAxis, YAxis, Cell } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";

interface SegmentsCardProps {
  segments: {
    nixtlaverse: number;
    dashboard: number;
    docs: number;
    other: number;
  };
}

const SEGMENT_CONFIG = [
  {
    key: "nixtlaverse",
    label: "Nixtlaverse",
    description: "nixtlaverse.nixtla.io",
    color: "var(--chart-1)",
  },
  {
    key: "docs",
    label: "TimeGPT Docs",
    description: "nixtla.io/docs & /documentation",
    color: "var(--chart-2)",
  },
  {
    key: "other",
    label: "Marketing",
    description: "nixtla.io (excl. docs & dashboard)",
    color: "var(--chart-4)",
  },
  {
    key: "dashboard",
    label: "Dashboard",
    description: "nixtla.io/dashboard",
    color: "var(--chart-3)",
  },
] as const;

const chartConfig = {
  visitors: {
    label: "Visitors",
  },
};

export function SegmentsCard({ segments }: SegmentsCardProps) {
  const total =
    segments.nixtlaverse + segments.dashboard + segments.docs + segments.other;

  const chartData = SEGMENT_CONFIG.map((seg) => ({
    name: seg.label,
    visitors: segments[seg.key],
    fill: seg.color,
  }));

  return (
    <div className="analytics-card">
      <h3 className="mb-1 text-sm font-medium text-ink-muted">
        Visitors by Section
      </h3>
      <p className="mb-4 text-xs text-ink-muted">
        {total.toLocaleString()} total unique visitors across all properties
      </p>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Horizontal bar chart */}
        <ChartContainer config={chartConfig} className="h-[180px] w-full">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ left: 0, right: 16 }}
            accessibilityLayer
          >
            <YAxis
              dataKey="name"
              type="category"
              tickLine={false}
              axisLine={false}
              width={100}
              tick={{ fontSize: 12 }}
            />
            <XAxis type="number" tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="visitors" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={index} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>

        {/* Legend with numbers */}
        <div className="flex flex-col justify-center gap-3">
          {SEGMENT_CONFIG.map((seg) => {
            const value = segments[seg.key];
            const pct = total > 0 ? Math.round((value / total) * 100) : 0;
            return (
              <div key={seg.key} className="flex items-center gap-3">
                <div
                  className="h-3 w-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: seg.color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium truncate">
                      {seg.label}
                    </span>
                    <span className="text-sm font-semibold tabular-nums">
                      {value.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-ink-muted truncate">
                      {seg.description}
                    </span>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {pct}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
