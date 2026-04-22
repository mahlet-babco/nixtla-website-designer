"use client";

import { Bar, BarChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";

interface TopSourcesChartProps {
  data: Array<{ source: string; visitors: number }>;
}

const chartConfig = {
  visitors: {
    label: "Visitors",
    color: "var(--chart-4)",
  },
};

export function TopSourcesChart({ data }: TopSourcesChartProps) {
  const chartData = data.map((d) => ({
    ...d,
    source: d.source || "Direct / None",
  }));

  return (
    <div className="analytics-card">
      <h3 className="section-label">Top Sources</h3>
      <ChartContainer config={chartConfig} className="h-[320px] w-full">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ left: 0, right: 16 }}
          accessibilityLayer
        >
          <YAxis
            dataKey="source"
            type="category"
            tickLine={false}
            axisLine={false}
            width={120}
            tick={{ fontSize: 11 }}
          />
          <XAxis type="number" tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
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
