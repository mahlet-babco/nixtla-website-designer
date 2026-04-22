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
      // Show the week's start date in the same "MMM D" format as daily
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
