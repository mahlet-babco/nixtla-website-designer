"use client";

import { Pie, PieChart, Cell } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";

interface DevicesChartProps {
  devices: Array<{ device: string; visitors: number }>;
  browsers: Array<{ browser: string; visitors: number }>;
}

const DEVICE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
];

const chartConfig = {
  visitors: {
    label: "Visitors",
  },
};

export function DevicesChart({ devices, browsers }: DevicesChartProps) {
  const totalDeviceVisitors = devices.reduce((sum, d) => sum + d.visitors, 0);
  const maxBrowserVisitors = browsers[0]?.visitors || 1;

  return (
    <div className="analytics-card">
      <h3 className="section-label">Devices & Browsers</h3>
      <div className="grid grid-cols-2 gap-6">
        {/* Devices donut */}
        <div>
          <ChartContainer
            config={chartConfig}
            className="mx-auto h-[160px] w-[160px]"
          >
            <PieChart>
              <ChartTooltip
                content={<ChartTooltipContent nameKey="device" />}
              />
              <Pie
                data={devices.map((d) => ({
                  ...d,
                  device: d.device || "(not set)",
                }))}
                dataKey="visitors"
                nameKey="device"
                innerRadius={45}
                outerRadius={70}
                strokeWidth={2}
                stroke="var(--canvas)"
              >
                {devices.map((_, index) => (
                  <Cell
                    key={index}
                    fill={DEVICE_COLORS[index % DEVICE_COLORS.length]}
                  />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
            {devices.map((d, i) => (
              <div key={d.device} className="flex items-center gap-1.5 text-xs">
                <div
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: DEVICE_COLORS[i % DEVICE_COLORS.length],
                  }}
                />
                <span className="text-ink-muted">
                  {d.device || "(not set)"}
                </span>
                <span className="font-medium tabular-nums">
                  {totalDeviceVisitors
                    ? `${Math.round((d.visitors / totalDeviceVisitors) * 100)}%`
                    : "0%"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Browsers bar list */}
        <div className="space-y-2">
          {browsers.map((item) => (
            <div key={item.browser} className="flex items-center gap-3">
              <div className="relative flex-1">
                <div
                  className="absolute inset-y-0 left-0 rounded-sm bg-chart-1"
                  style={{
                    width: `${(item.visitors / maxBrowserVisitors) * 100}%`,
                  }}
                />
                <span className="relative z-10 block px-2 py-1 text-xs">
                  {item.browser}
                </span>
              </div>
              <span className="min-w-[3rem] text-right text-xs font-medium tabular-nums text-ink-muted">
                {item.visitors.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
