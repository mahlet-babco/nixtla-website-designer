"use client";

import { Bar, BarChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";

interface TopPagesChartProps {
  data: Array<{ page: string; visitors: number; pageviews: number }>;
}

const chartConfig = {
  visitors: {
    label: "Visitors",
    color: "var(--chart-1)",
  },
};

function truncatePath(path: string, maxLen = 35): string {
  if (path.length <= maxLen) return path;
  return path.slice(0, maxLen - 1) + "\u2026";
}

export function TopPagesChart({ data }: TopPagesChartProps) {
  const chartData = data.map((d) => ({
    ...d,
    shortPage: truncatePath(d.page),
  }));

  return (
    <div className="analytics-card">
      <h3 className="section-label">Top Pages</h3>
      <ChartContainer config={chartConfig} className="h-[320px] w-full">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ left: 0, right: 16 }}
          accessibilityLayer
        >
          <YAxis
            dataKey="shortPage"
            type="category"
            tickLine={false}
            axisLine={false}
            width={160}
            tick={{ fontSize: 11 }}
          />
          <XAxis type="number" tickLine={false} axisLine={false} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(_v, payload) => {
                  const item = payload?.[0]?.payload;
                  return item?.page || String(_v);
                }}
              />
            }
          />
          <Bar
            dataKey="visitors"
            fill="var(--color-visitors)"
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ChartContainer>
    </div>
  );
}
