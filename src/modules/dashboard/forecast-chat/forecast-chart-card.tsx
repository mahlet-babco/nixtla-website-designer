"use client";

import { useRef } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Download } from "lucide-react";
import * as XLSX from "xlsx";
import { cn } from "@/shared/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────

export interface ForecastData {
  dates: string[];
  actual: number[];
  forecast: number[];
  lo80?: number[];
  hi80?: number[];
  lo95?: number[];
  hi95?: number[];
  model: string;
  horizon: number;
  freq: string;
  reason?: string;
}

interface ForecastChartCardProps {
  data: ForecastData;
  id: string;
}

// ── Chart data point ──────────────────────────────────────────────────────

interface ChartPoint {
  date: string;
  actual?: number;
  forecast?: number;
  ci80?: [number, number];
  ci95?: [number, number];
}

// ── Custom tooltip ────────────────────────────────────────────────────────

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number | number[]; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-none border border-border bg-surface px-3 py-2 text-xs space-y-1">
      <p className="font-medium">{label}</p>
      {payload.map((entry) => {
        if (entry.name === "ci95" || entry.name === "ci80") return null;
        const val = Array.isArray(entry.value) ? entry.value : entry.value;
        if (val === undefined || val === null) return null;
        return (
          <p key={entry.name} style={{ color: entry.color }}>
            {entry.name === "actual" ? "Actual" : "Forecast"}:{" "}
            <span className="font-medium">
              {typeof val === "number" ? val.toFixed(2) : String(val)}
            </span>
          </p>
        );
      })}
    </div>
  );
}

// ── Download helpers ──────────────────────────────────────────────────────

function downloadCSV(data: ForecastData, filename: string) {
  const rows: string[] = ["date,actual,forecast,lo80,hi80,lo95,hi95"];
  const n = data.dates.length;
  for (let i = 0; i < n; i++) {
    const actual = i < data.actual.length ? data.actual[i] : "";
    const forecast =
      i >= data.actual.length ? data.forecast[i - data.actual.length] : "";
    const lo80 =
      data.lo80 && i >= data.actual.length
        ? (data.lo80[i - data.actual.length] ?? "")
        : "";
    const hi80 =
      data.hi80 && i >= data.actual.length
        ? (data.hi80[i - data.actual.length] ?? "")
        : "";
    const lo95 =
      data.lo95 && i >= data.actual.length
        ? (data.lo95[i - data.actual.length] ?? "")
        : "";
    const hi95 =
      data.hi95 && i >= data.actual.length
        ? (data.hi95[i - data.actual.length] ?? "")
        : "";
    rows.push(
      `${data.dates[i]},${actual},${forecast},${lo80},${hi80},${lo95},${hi95}`
    );
  }

  const blob = new Blob([rows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadExcel(data: ForecastData, filename: string) {
  const rows: Array<Record<string, string | number>> = [];
  const n = data.dates.length;

  for (let i = 0; i < n; i++) {
    const row: Record<string, string | number> = { date: data.dates[i] };
    if (i < data.actual.length) row.actual = data.actual[i];
    const fIdx = i - data.actual.length;
    if (i >= data.actual.length) {
      row.forecast = data.forecast[fIdx];
      if (data.lo80) row.lo80 = data.lo80[fIdx];
      if (data.hi80) row.hi80 = data.hi80[fIdx];
      if (data.lo95) row.lo95 = data.lo95[fIdx];
      if (data.hi95) row.hi95 = data.hi95[fIdx];
    }
    rows.push(row);
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Forecast");
  XLSX.writeFile(wb, filename);
}

async function downloadPNG(elementId: string, filename: string) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const html2canvas = (await import("html2canvas")).default;
  const canvas = await html2canvas(el, { backgroundColor: null, scale: 2 });
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}

async function downloadPDF(elementId: string, filename: string) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const html2canvas = (await import("html2canvas")).default;
  const { jsPDF } = await import("jspdf");
  const canvas = await html2canvas(el, {
    backgroundColor: "#ffffff",
    scale: 2,
  });
  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "px",
    format: [canvas.width / 2, canvas.height / 2],
  });
  pdf.addImage(imgData, "PNG", 0, 0, canvas.width / 2, canvas.height / 2);
  pdf.save(filename);
}

// ── Frequency label ───────────────────────────────────────────────────────

function freqLabel(freq: string): string {
  const map: Record<string, string> = {
    H: "Hourly",
    D: "Daily",
    W: "Weekly",
    M: "Monthly",
    Y: "Yearly",
  };
  return map[freq.toUpperCase()] ?? freq;
}

// ── Compute tight Y-axis domain ───────────────────────────────────────────

function computeYDomain(points: ChartPoint[]): [number, number] {
  const vals: number[] = [];
  for (const pt of points) {
    if (pt.actual !== undefined) vals.push(pt.actual);
    if (pt.forecast !== undefined) vals.push(pt.forecast);
    if (pt.ci80) {
      vals.push(pt.ci80[0]);
      vals.push(pt.ci80[1]);
    }
    if (pt.ci95) {
      vals.push(pt.ci95[0]);
      vals.push(pt.ci95[1]);
    }
  }
  if (vals.length === 0) return [0, 1];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const pad = (max - min) * 0.1 || Math.abs(min) * 0.1 || 1;
  return [min - pad, max + pad];
}

// ── Build chart data ──────────────────────────────────────────────────────

function buildChartData(data: ForecastData): {
  points: ChartPoint[];
  forecastStartIdx: number;
} {
  const { dates, actual, forecast, lo80, hi80, lo95, hi95 } = data;
  const forecastStartIdx = actual.length;

  // Show last 60 actual points + all forecast points to keep chart readable
  const actualStart = Math.max(0, actual.length - 60);

  const points: ChartPoint[] = [];

  // Historical points
  for (let i = actualStart; i < actual.length; i++) {
    points.push({
      date: dates[i],
      actual: actual[i],
    });
  }

  // Forecast points
  for (let i = 0; i < forecast.length; i++) {
    const dateIdx = forecastStartIdx + i;
    const point: ChartPoint = {
      date: dates[dateIdx] ?? `+${i + 1}`,
      forecast: forecast[i],
    };

    if (lo80 && hi80) {
      point.ci80 = [lo80[i], hi80[i]];
    }
    if (lo95 && hi95) {
      point.ci95 = [lo95[i], hi95[i]];
    }

    points.push(point);
  }

  return { points, forecastStartIdx: actual.length - actualStart };
}

// ── Main component ────────────────────────────────────────────────────────

export function ForecastChartCard({ data, id }: ForecastChartCardProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const { points, forecastStartIdx } = buildChartData(data);
  const yDomain = computeYDomain(points);
  const forecastStartDate = points[forecastStartIdx]?.date;

  const baseFilename = `forecast-${data.model}-h${data.horizon}`;
  const hasCI80 = !!(data.lo80 && data.hi80);
  const hasCI95 = !!(data.lo95 && data.hi95);

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-surface overflow-hidden my-3"
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold">TimeGPT Forecast</span>
            <Badge variant="outline" className="text-[0.625rem] font-mono">
              {data.model}
            </Badge>
            <Badge variant="secondary" className="text-[0.625rem]">
              h={data.horizon}
            </Badge>
            <Badge variant="secondary" className="text-[0.625rem]">
              {freqLabel(data.freq)}
            </Badge>
          </div>
          {data.reason && (
            <p className="text-xs mt-1 max-w-xl">{data.reason}</p>
          )}
        </div>

        {/* Download buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs font-sans normal-case gap-1"
            onClick={() => downloadCSV(data, `${baseFilename}.csv`)}
          >
            <Download className="h-3 w-3" />
            CSV
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs font-sans normal-case gap-1"
            onClick={() => downloadExcel(data, `${baseFilename}.xlsx`)}
          >
            <Download className="h-3 w-3" />
            Excel
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs font-sans normal-case gap-1"
            onClick={() => downloadPNG(id, `${baseFilename}.png`)}
          >
            <Download className="h-3 w-3" />
            PNG
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs font-sans normal-case gap-1"
            onClick={() => downloadPDF(id, `${baseFilename}.pdf`)}
          >
            <Download className="h-3 w-3" />
            PDF
          </Button>
        </div>
      </div>

      {/* Chart */}
      <div id={id} ref={chartContainerRef} className="px-4 pb-4 bg-surface">
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart
            data={points}
            margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              width={50}
              domain={yDomain}
              tickFormatter={(v: number) =>
                v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(1)
              }
            />
            <Tooltip content={<CustomTooltip />} />

            {/* 95% CI */}
            {hasCI95 && (
              <Area
                type="monotone"
                dataKey="ci95"
                fill="hsl(24 95% 60%)"
                stroke="none"
                fillOpacity={0.1}
                name="ci95"
                isAnimationActive={false}
              />
            )}

            {/* 80% CI */}
            {hasCI80 && (
              <Area
                type="monotone"
                dataKey="ci80"
                fill="hsl(24 95% 55%)"
                stroke="none"
                fillOpacity={0.2}
                name="ci80"
                isAnimationActive={false}
              />
            )}

            {/* Actual line */}
            <Line
              type="monotone"
              dataKey="actual"
              stroke="hsl(221 83% 53%)"
              strokeWidth={2}
              dot={false}
              name="actual"
              isAnimationActive={false}
              connectNulls={false}
            />

            {/* Forecast line */}
            <Line
              type="monotone"
              dataKey="forecast"
              stroke="hsl(24 95% 53%)"
              strokeWidth={2}
              strokeDasharray="6 3"
              dot={false}
              name="forecast"
              isAnimationActive={false}
              connectNulls={false}
            />

            {/* Reference line at forecast start */}
            {forecastStartDate && (
              <ReferenceLine
                x={forecastStartDate}
                stroke="var(--ink-muted)"
                strokeDasharray="3 3"
                strokeOpacity={0.5}
                label={{
                  value: "Forecast",
                  position: "top",
                  fontSize: 9,
                  fill: "var(--ink-muted)",
                }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-1 justify-center flex-wrap">
          <LegendItem color="hsl(221 83% 53%)" label="Actual" style="solid" />
          <LegendItem color="hsl(24 95% 53%)" label="Forecast" style="dashed" />
          {hasCI80 && (
            <LegendItem
              color="hsl(24 95% 55%)"
              label="80% CI"
              style="area"
              opacity={0.3}
            />
          )}
          {hasCI95 && (
            <LegendItem
              color="hsl(24 95% 60%)"
              label="95% CI"
              style="area"
              opacity={0.15}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Legend item ───────────────────────────────────────────────────────────

function LegendItem({
  color,
  label,
  style,
  opacity = 1,
}: {
  color: string;
  label: string;
  style: "solid" | "dashed" | "area";
  opacity?: number;
}) {
  return (
    <div className="flex items-center gap-1.5 text-[0.625rem]">
      {style === "area" ? (
        <span
          className="w-4 h-3 rounded-sm inline-block"
          style={{ backgroundColor: color, opacity }}
        />
      ) : (
        <span
          className="w-4 h-0.5 inline-block"
          style={{
            backgroundColor: color,
            borderTop: style === "dashed" ? `2px dashed ${color}` : undefined,
            height: style === "dashed" ? 0 : undefined,
          }}
        />
      )}
      <span>{label}</span>
    </div>
  );
}
