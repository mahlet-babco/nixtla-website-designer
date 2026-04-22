"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";
import { Phone } from "lucide-react";

interface CallsBookedChartProps {
  total: number;
  data: Array<{ time: string; count: number }>;
  period: string;
}

const chartConfig = {
  count: {
    label: "Calls Booked",
    color: "var(--chart-3)",
  },
};

function formatTimeLabel(time: string, period: string): string {
  if (period === "day") {
    const match = time.match(/(\d{2}):\d{2}:\d{2}/);
    if (match) {
      const hour = parseInt(match[1]);
      if (hour === 0) return "12am";
      if (hour === 12) return "12pm";
      return hour > 12 ? `${hour - 12}pm` : `${hour}am`;
    }
    return time;
  }
  const d = new Date(time + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function CallsBookedChart({
  total,
  data,
  period,
}: CallsBookedChartProps) {
  const hasData = data.length > 0;

  return (
    <div className="analytics-card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-medium text-ink-muted">Calls Booked</h3>
        <div className="flex items-center gap-2 rounded-md px-3 py-1.5">
          <Phone className="icon-sm" />
          <span className="text-lg font-semibold">{total}</span>
        </div>
      </div>
      {hasData ? (
        <ChartContainer config={chartConfig} className="h-[180px] w-full">
          <BarChart data={data} accessibilityLayer>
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
            <YAxis
              tickLine={false}
              axisLine={false}
              width={32}
              allowDecimals={false}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(v) => formatTimeLabel(String(v), period)}
                />
              }
            />
            <Bar
              dataKey="count"
              fill="var(--color-count)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      ) : (
        <div className="flex h-[180px] items-center justify-center text-sm text-ink-muted">
          No calls booked in this period
        </div>
      )}
    </div>
  );
}
