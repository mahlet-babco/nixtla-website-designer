"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import type { ChartData } from "@/shared/types/model-comparison";

interface ComparisonChartProps {
  data: ChartData;
  models: string[];
}

const MODEL_COLORS: Record<string, string> = {
  "timegpt-1": "#3b82f6", // blue-500
  "timegpt-1-long-horizon": "#f97316", // orange-500
};

const FALLBACK_COLORS = ["#8b5cf6", "#10b981", "#ec4899", "#eab308"];

function getModelColor(model: string, index: number): string {
  return MODEL_COLORS[model] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

function formatModelLabel(model: string): string {
  switch (model) {
    case "timegpt-1":
      return "TimeGPT-1";
    case "timegpt-1-long-horizon":
      return "TimeGPT-1 Long Horizon";
    default:
      return model;
  }
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

interface TooltipPayloadEntry {
  name: string;
  value: number | null;
  color: string;
  strokeDasharray?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 shadow-md text-xs space-y-1">
      <p className="font-medium text-ink mb-1">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-3 rounded-sm shrink-0"
            style={{
              backgroundColor: entry.color,
              opacity: entry.value === null ? 0.3 : 1,
            }}
          />
          <span className="text-ink-muted">{entry.name}:</span>
          <span className="font-medium text-ink">
            {entry.value !== null ? Number(entry.value).toLocaleString() : "—"}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ComparisonChart({ data, models }: ComparisonChartProps) {
  const { points, cvStart } = data;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Forecast vs Actual</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart
            data={points}
            margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              opacity={0.5}
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: "var(--ink-muted)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: "var(--ink-muted)" }}
              tickLine={false}
              axisLine={false}
              width={50}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              formatter={(value: string) => (
                <span className="text-xs text-ink">{value}</span>
              )}
            />

            {/* Reference line at start of CV window */}
            {cvStart > 0 && (
              <ReferenceLine
                x={points[cvStart]?.date}
                stroke="var(--ink-muted)"
                strokeDasharray="4 4"
                opacity={0.5}
              />
            )}

            {/* Actual data line */}
            <Line
              type="monotone"
              dataKey="actual"
              name="Actual"
              stroke="var(--ink-muted)"
              strokeWidth={2}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />

            {/* Model prediction lines */}
            {models.map((model, idx) => (
              <Line
                key={model}
                type="monotone"
                dataKey={model}
                name={formatModelLabel(model)}
                stroke={getModelColor(model, idx)}
                strokeWidth={1.5}
                strokeDasharray="5 3"
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>

        <p className="mt-2 text-center">
          Dashed vertical line marks the start of the cross-validation window.
          Dashed model lines are predictions; solid gray is actual.
        </p>
      </CardContent>
    </Card>
  );
}
