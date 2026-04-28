"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import {
  Upload,
  Download,
  Loader2,
  ChevronUp,
  ChevronDown,
  FileDown,
  Star,
  User,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import dynamic from "next/dynamic";
import { useDashboardData } from "@/shared/context/dashboard-data-context";
import { track } from "@/shared/lib/analytics";
import { cn } from "@/shared/lib/utils";
import type { BlogChartConfig } from "@/shared/types/charts";

const BlogPostCharts = dynamic(
  () => import("@/shared/components/blog/blogCharts/blog-post-charts"),
  { ssr: false }
);

const DEV_BYPASS =
  process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === "true" ||
  process.env.NODE_ENV === "development";

// ─── Demo forecast generator ──────────────────────────────────────────────────

const DEMO_SERIES = ["DE", "FR", "NP", "BE"];

function generateSeriesForecast(offset = 0): BlogChartConfig {
  const historicalRows: Record<string, string | number>[] = [];
  const forecastRows: Record<string, string | number>[] = [];
  const base = 420 + offset;

  for (let i = 0; i < 30; i++) {
    const d = new Date(2026, 0, 1 + i);
    const date = d.toISOString().slice(0, 10);
    const value = base + 80 * Math.sin((i * 2 * Math.PI) / 7) + (Math.random() - 0.5) * 40 + i * 1.2;
    historicalRows.push({ date, Historical: Math.round(value * 10) / 10 });
  }

  historicalRows[historicalRows.length - 1].Forecast =
    historicalRows[historicalRows.length - 1].Historical;

  for (let i = 0; i < 14; i++) {
    const d = new Date(2026, 0, 31 + i);
    const date = d.toISOString().slice(0, 10);
    const value = base + 80 * Math.sin(((30 + i) * 2 * Math.PI) / 7) + (Math.random() - 0.5) * 20 + (30 + i) * 1.2;
    forecastRows.push({ date, Forecast: Math.round(value * 10) / 10 });
  }

  return {
    data: [...historicalRows, ...forecastRows] as BlogChartConfig["data"],
    series: FORECAST_SERIES,
    xAxis: { dataKey: "date" },
  };
}

function generateDemoForecasts(): Record<string, BlogChartConfig> {
  const result: Record<string, BlogChartConfig> = {};
  DEMO_SERIES.forEach((id, i) => { result[id] = generateSeriesForecast(i * 35); });
  return result;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const EXAMPLE_CSVS = [
  {
    label: "ELECTRICITY (NO EXOGENOUS)",
    url: "https://raw.githubusercontent.com/Nixtla/transfer-learning-time-series/main/datasets/electricity.csv",
  },
  {
    label: "ELECTRICITY (WITH EXOGENOUS)",
    url: "https://raw.githubusercontent.com/Nixtla/transfer-learning-time-series/main/datasets/electricity-short-with-ex-vars.csv",
  },
  {
    label: "FUTURE EXOGENOUS",
    url: "https://raw.githubusercontent.com/Nixtla/transfer-learning-time-series/main/datasets/electricity-short-future-ex-vars.csv",
  },
];

const FREQUENCY_OPTIONS = [
  { value: "T", label: "Minutely (T)" },
  { value: "h", label: "Hourly (h)" },
  { value: "D", label: "Daily (D)" },
  { value: "W", label: "Weekly (W)" },
  { value: "MS", label: "Monthly (MS)" },
  { value: "QS", label: "Quarterly (QS)" },
  { value: "YS", label: "Yearly (YS)" },
];

const FORECAST_SERIES = [
  { id: "historical", dataKey: "Historical", name: "Historical", column: "Historical", color: "chart-1", type: "line" as const },
  { id: "forecast", dataKey: "Forecast", name: "Forecast", column: "Forecast", color: "chart-2", type: "line" as const, strokeDashArray: "6 3" },
];

// ─── Info panel definitions ───────────────────────────────────────────────────

type InfoKey =
  | "default" | "historical_data" | "future_exogenous" | "id" | "time"
  | "target" | "separator" | "frequency" | "horizon" | "confidence"
  | "model" | "finetune_steps" | "finetune_depth" | "finetune_loss" | "api_key";

const INFO: Record<InfoKey, { title: string; body: React.ReactNode }> = {
  default: { title: "", body: null }, // handled separately
  historical_data: {
    title: "Historical Data",
    body: <p className="text-sm text-ink-muted leading-relaxed">Upload a CSV file containing your historical time series data. The file must contain at minimum an ID column, a timestamp column, and a target column.</p>,
  },
  future_exogenous: {
    title: "Future Exogenous Data",
    body: <p className="text-sm text-ink-muted leading-relaxed">Exogenous variables are external factors that may influence your forecast. Upload a CSV with future values of these variables if you have them — for example, planned promotions, holidays, or weather forecasts.</p>,
  },
  id: {
    title: "ID Column",
    body: <p className="text-sm text-ink-muted leading-relaxed">The name of the column in your CSV that identifies each unique time series. For example, if you have multiple products, each product would have its own unique ID. Defaults to <code className="font-dot-gothic">unique_id</code>.</p>,
  },
  time: {
    title: "Time Column",
    body: <p className="text-sm text-ink-muted leading-relaxed">The name of the column that contains your timestamps. Timestamps should be in a standard date or datetime format (e.g. <code className="font-dot-gothic">2024-01-15</code>). Defaults to <code className="font-dot-gothic">ds</code>.</p>,
  },
  target: {
    title: "Target Column",
    body: <p className="text-sm text-ink-muted leading-relaxed">The name of the column containing the values you want to forecast — for example, sales, energy demand, or website traffic. Defaults to <code className="font-dot-gothic">y</code>.</p>,
  },
  separator: {
    title: "Data Separator",
    body: <p className="text-sm text-ink-muted leading-relaxed">The character used to separate columns in your CSV file. The most common separator is a comma (<code className="font-dot-gothic">,</code>). Some files use semicolons (<code className="font-dot-gothic">;</code>) or tabs.</p>,
  },
  frequency: {
    title: "Data Frequency",
    body: <p className="text-sm text-ink-muted leading-relaxed">How often your data is recorded — hourly, daily, weekly, etc. TimeGPT uses this to understand the patterns in your data and generate accurate predictions at the right time granularity.</p>,
  },
  horizon: {
    title: "Forecast Horizon",
    body: (
      <div className="space-y-4 text-sm text-ink-muted leading-relaxed">
        <p>Forecast Horizon is how far into the future you want to predict.</p>
        <ul className="list-disc pl-4 space-y-1">
          <li>If your data is hourly and you set horizon to 24, you&apos;ll get predictions for the next 24 hours</li>
          <li>If your data is daily and you set horizon to 30, you&apos;ll get predictions for the next 30 days</li>
          <li>If your data is monthly and you set horizon to 12, you&apos;ll get predictions for the next 12 months</li>
        </ul>
        <p>Simple way to think about it: &quot;How many steps ahead do I want to see?&quot;</p>
        <p>For example, if you&apos;re forecasting sales:</p>
        <ul className="list-disc pl-4 space-y-1">
          <li>Horizon of 7 (with daily data) = next week&apos;s sales</li>
          <li>Horizon of 90 (with daily data) = next quarter&apos;s sales</li>
        </ul>
      </div>
    ),
  },
  confidence: {
    title: "Confidence Interval",
    body: <p className="text-sm text-ink-muted leading-relaxed">The confidence interval defines the range around the forecast within which the true value is likely to fall. A 90% interval means the actual value will fall within the shaded band 90% of the time. Higher values produce wider, more conservative bands.</p>,
  },
  model: {
    title: "Model Selection",
    body: (
      <div className="space-y-3 text-sm text-ink-muted leading-relaxed">
        <p><strong className="text-ink">timegpt-1</strong> — Best for most use cases. Optimised for short to medium-horizon forecasting across a wide variety of datasets.</p>
        <p><strong className="text-ink">timegpt-1-long-horizon</strong> — Designed for datasets where you need to predict far into the future. Use this when your horizon is large relative to your data frequency.</p>
      </div>
    ),
  },
  finetune_steps: {
    title: "Fine-tune Steps",
    body: <p className="text-sm text-ink-muted leading-relaxed">Number of gradient-descent steps used to adapt TimeGPT to your specific dataset. More steps can improve accuracy on unique patterns but increase processing time. Set to 0 to skip fine-tuning entirely.</p>,
  },
  finetune_depth: {
    title: "Fine-tune Depth",
    body: <p className="text-sm text-ink-muted leading-relaxed">Controls how many layers of the model are updated during fine-tuning. Depth 1 updates only the output layer (fast, less risk of overfitting). Higher depths update more layers, which can capture deeper patterns but requires more steps.</p>,
  },
  finetune_loss: {
    title: "Fine-tune Loss",
    body: (
      <div className="space-y-2 text-sm text-ink-muted leading-relaxed">
        <p>The loss function used to optimise the model during fine-tuning:</p>
        <ul className="list-disc pl-4 space-y-1">
          <li><strong className="text-ink">Default</strong> — MAE-based, works well for most datasets</li>
          <li><strong className="text-ink">MAE</strong> — Mean Absolute Error, robust to outliers</li>
          <li><strong className="text-ink">MSE</strong> — Mean Squared Error, penalises large errors more</li>
          <li><strong className="text-ink">RMSE</strong> — Root MSE, same units as your target</li>
          <li><strong className="text-ink">MAPE</strong> — Good when relative errors matter more than absolute ones</li>
        </ul>
      </div>
    ),
  },
  api_key: {
    title: "API Key",
    body: <p className="text-sm text-ink-muted leading-relaxed">Select the API key to authenticate your forecast request. You can manage your API keys from the API Keys page. Each key is scoped to your personal workspace and subject to your plan&apos;s rate limits.</p>,
  },
};

// ─── Helper components ────────────────────────────────────────────────────────

function InfoButton({
  field,
  active,
  onClick,
}: {
  field: InfoKey;
  active: boolean;
  onClick: (f: InfoKey) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(field)}
      className={cn(
        "size-4 rounded-full border flex items-center justify-center shrink-0 transition-colors",
        "text-[9px] leading-none font-medium",
        active
          ? "border-ink bg-ink text-canvas"
          : "border-ink-muted text-ink-muted hover:border-ink hover:text-ink"
      )}
      aria-label={`Info: ${field}`}
    >
      i
    </button>
  );
}

function FieldRow({
  label,
  field,
  activeInfo,
  onInfo,
  children,
}: {
  label: string;
  field: InfoKey;
  activeInfo: InfoKey;
  onInfo: (f: InfoKey) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <span className="eyebrow-sm text-ink-muted">{label}</span>
        <InfoButton field={field} active={activeInfo === field} onClick={onInfo} />
      </div>
      {children}
    </div>
  );
}

function SliderField({
  label,
  field,
  min = 0,
  max = 100,
  value,
  onChange,
  activeInfo,
  onInfo,
}: {
  label: string;
  field: InfoKey;
  min?: number;
  max?: number;
  value: string;
  onChange: (v: string) => void;
  activeInfo: InfoKey;
  onInfo: (f: InfoKey) => void;
}) {
  const pct = ((Number(value) - min) / (max - min)) * 100;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        <span className="eyebrow-sm text-ink-muted">{label}</span>
        <InfoButton field={field} active={activeInfo === field} onClick={onInfo} />
      </div>
      <div className="relative" style={{ paddingTop: "18px" }}>
        <span
          className="absolute top-0 text-xs font-medium text-ink"
          style={{ left: `calc(${pct}% - ${pct * 0.12}px)` }}
        >
          {value}
        </span>
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-[2px] cursor-pointer"
          style={{ accentColor: "#5b7ac5" }}
        />
      </div>
      <div className="flex justify-between">
        <span className="text-xs text-ink-muted">{min}</span>
        <span className="text-xs text-ink-muted">{max}</span>
      </div>
    </div>
  );
}

function UploadArea({
  file,
  inputRef,
  onFile,
}: {
  file: File | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFile: (f: File | null) => void;
}) {
  return (
    <div
      className="border border-dashed border-border flex items-center justify-center cursor-pointer hover:bg-muted/30 transition-colors"
      style={{ height: "72px" }}
      onClick={() => inputRef.current?.click()}
    >
      <span className="text-xs text-ink-muted">
        {file ? file.name : "Upload your file here (must be in CSV format!)"}
      </span>
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}

function SectionHeader({
  number,
  title,
  open,
  onToggle,
}: {
  number: number;
  title: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between py-3 hover:opacity-70 transition-opacity"
    >
      <span className="text-sm font-medium">
        {number}. {title}
      </span>
      {open ? (
        <ChevronUp className="size-4 text-ink-muted" />
      ) : (
        <ChevronDown className="size-4 text-ink-muted" />
      )}
    </button>
  );
}

// ─── Mini chart for the right panel ──────────────────────────────────────────

function MiniLineChart({
  data,
  splitAt,
}: {
  data: number[];
  splitAt: number;
}) {
  const w = 300;
  const h = 80;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = (subset: number[], startIdx: number) =>
    subset
      .map(
        (v, i) =>
          `${((startIdx + i) / (data.length - 1)) * w},${h - ((v - min) / range) * (h - 8) - 4}`
      )
      .join(" ");

  const hist = data.slice(0, splitAt);
  const fore = data.slice(splitAt - 1);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: "80px" }}>
      <polyline fill="none" stroke="#94a3b8" strokeWidth="1.5" points={pts(hist, 0)} />
      <polyline fill="none" stroke="#5b7ac5" strokeWidth="1.5" strokeDasharray="4 2" points={pts(fore, splitAt - 1)} />
    </svg>
  );
}

const SAMPLE_DATA_1 = [3.2, 4.1, 3.8, 5.2, 4.6, 3.1, 4.8, 3.9, 2.8, 2.1, 1.8];
const SAMPLE_DATA_2 = [2.1, 3.4, 2.8, 4.1, 3.6, 2.9, 4.2, 3.5, 2.3, 1.9, 1.5];

// ─── Right panel content ──────────────────────────────────────────────────────

function DefaultPanel() {
  return (
    <div className="space-y-6">
      {/* Illustration */}
      <div
        className="w-full flex items-center justify-center"
        style={{
          height: "180px",
          backgroundImage: "url(/img/backgrounds/bg-carousel-1.webp)",
          backgroundSize: "100% 100%",
        }}
      >
        <div
          className="border border-white/30 bg-white/15 backdrop-blur-sm flex items-center justify-center"
          style={{ width: "64px", height: "64px" }}
        >
          <User className="size-7 text-white/70" />
        </div>
      </div>

      {/* Heading */}
      <div>
        <h2 className="font-dot-gothic leading-tight" style={{ fontSize: "32px", marginBottom: "6px" }}>
          Time Series Playground
        </h2>
        <p className="text-sm text-ink-muted">Try out TimeGPT</p>
      </div>

      {/* Bullets */}
      <ul className="space-y-2">
        {[
          "Upload your data",
          "Configure your graph",
          "Adjust fine-tune settings",
          "Enter your API Key",
          "See your projection!",
        ].map((item) => (
          <li key={item} className="flex items-center gap-2 text-sm text-ink-muted">
            <Star className="size-3.5 shrink-0" />
            {item}
          </li>
        ))}
      </ul>

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Example charts */}
      <div>
        <p className="text-sm font-medium mb-4">Example Projection Graphs</p>
        <div className="space-y-4">
          <div>
            <p className="text-xs text-ink-muted mb-1">unique_id = BE</p>
            <MiniLineChart data={SAMPLE_DATA_1} splitAt={8} />
          </div>
          <div>
            <p className="text-xs text-ink-muted mb-1">unique_id = ES</p>
            <MiniLineChart data={SAMPLE_DATA_2} splitAt={8} />
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoPanel({ infoKey }: { infoKey: InfoKey }) {
  const panel = INFO[infoKey];
  return (
    <div className="space-y-4">
      <h2 className="font-dot-gothic leading-tight" style={{ fontSize: "38px" }}>
        {panel.title}
      </h2>
      <div>{panel.body}</div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

function truncateKey(value: string): string {
  if (value.length <= 16) return value;
  return `${value.slice(0, 10)}...${value.slice(-6)}`;
}

export default function PlaygroundPage() {
  const { keys } = useDashboardData();

  // Form state
  const [selectedKey, setSelectedKey] = useState("");
  const [model, setModel] = useState("timegpt-1");
  const [horizon, setHorizon] = useState("50");
  const [frequency, setFrequency] = useState("h");
  const [confidenceLevel, setConfidenceLevel] = useState("50");
  const [idColumn, setIdColumn] = useState("unique_id");
  const [timeColumn, setTimeColumn] = useState("ds");
  const [targetColumn, setTargetColumn] = useState("y");
  const [separator, setSeparator] = useState(",");
  const [finetuneSteps, setFinetuneSteps] = useState("50");
  const [finetuneDepth, setFinetuneDepth] = useState("1");
  const [lossFunction, setLossFunction] = useState("default");
  const [historicalFile, setHistoricalFile] = useState<File | null>(null);
  const [futureFile, setFutureFile] = useState<File | null>(null);

  // Section open/closed
  const [sec1Open, setSec1Open] = useState(true);
  const [sec2Open, setSec2Open] = useState(true);
  const [sec3Open, setSec3Open] = useState(true);
  const [sec4Open, setSec4Open] = useState(true);

  // Info panel
  const [activeInfo, setActiveInfo] = useState<InfoKey>("default");

  // Results
  const [forecasts, setForecasts] = useState<Record<string, BlogChartConfig> | null>(null);
  const [selectedSeries, setSelectedSeries] = useState(DEMO_SERIES[0]);
  const [forecasting, setForecasting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const historicalInputRef = useRef<HTMLInputElement>(null);
  const futureInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedKey && keys.length > 0) setSelectedKey(keys[0].value);
  }, [keys, selectedKey]);

  const handleInfo = (field: InfoKey) => {
    setActiveInfo((prev) => (prev === field ? "default" : field));
  };

  const handleGenerate = async () => {
    setForecasting(true);
    setError(null);

    if (DEV_BYPASS) {
      await new Promise((r) => setTimeout(r, 1500));
      startTransition(() => {
        setForecasts(generateDemoForecasts());
        setSelectedSeries(DEMO_SERIES[0]);
      });
      setForecasting(false);
      return;
    }

    if (!selectedKey || !historicalFile) { setForecasting(false); return; }
    try {
      const formData = new FormData();
      formData.append("apiKey", selectedKey);
      formData.append("model", model);
      formData.append("horizon", horizon);
      formData.append("lossFunction", lossFunction);
      formData.append("frequency", frequency);
      formData.append("confidenceLevel", confidenceLevel);
      formData.append("idColumn", idColumn);
      formData.append("timeColumn", timeColumn);
      formData.append("targetColumn", targetColumn);
      formData.append("finetuneSteps", finetuneSteps);
      formData.append("finetuneDepth", finetuneDepth);
      formData.append("historicalFile", historicalFile);
      if (futureFile) formData.append("futureFile", futureFile);

      const response = await fetch("/api/playground/forecast", { method: "POST", body: formData });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to generate forecast");
      }
      const result = await response.json();

      const historicalRows = (result.historical ?? []).map((p: { date: string; value: number }) => ({ date: p.date, Historical: p.value }));
      const forecastRows = (result.forecast ?? []).map((p: { date: string; value: number }) => ({ date: p.date, Forecast: p.value }));
      if (historicalRows.length > 0 && forecastRows.length > 0) {
        historicalRows[historicalRows.length - 1].Forecast = historicalRows[historicalRows.length - 1].Historical;
      }

      startTransition(() => {
        const cfg = { data: [...historicalRows, ...forecastRows] as BlogChartConfig["data"], series: FORECAST_SERIES, xAxis: { dataKey: "date" } };
        setForecasts({ [idColumn]: cfg });
        setSelectedSeries(idColumn);
      });
      track({ event: "forecast_generated", properties: { model, horizon: Number(horizon), freq: frequency } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setForecasting(false);
    }
  };

  const dividerRow = <div className="h-px bg-border" />;

  const activeChart = forecasts ? forecasts[selectedSeries] : null;
  const seriesIds = forecasts ? Object.keys(forecasts) : [];

  const handleDownloadForecast = () => {
    if (!activeChart) return;
    const headers = "date,historical,forecast\n";
    const rows = (activeChart.data ?? []).map((row) => `${row.date ?? ""},${row.Historical ?? ""},${row.Forecast ?? ""}`).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `forecast_${selectedSeries}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  };

  // ── Forecast result view ──
  if (forecasts) {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        {/* Header — matches other dashboard pages */}
        <div style={{ padding: "15px 30px 0 30px", flexShrink: 0 }}>
          {/* Eyebrow */}
          <div className="flex items-center justify-between mb-[30px]">
            <p className="eyebrow-sm text-ink-muted">TIME SERIES PLAYGROUND</p>
          </div>

          {/* Heading + buttons */}
          <div className="flex items-center justify-between" style={{ marginBottom: "16px" }}>
            <h1 className="font-dot-gothic leading-none" style={{ fontSize: "38px" }}>Your Forecast</h1>
            <div style={{ display: "flex", gap: "8px" }}>
              <Button variant="outline" size="sm" onClick={handleDownloadForecast}
                data-track-event="cta_click" data-track-label="download_forecast" data-track-section="playground">
                <Download className="size-3.5" /> DOWNLOAD FORECAST
              </Button>
              <Button size="sm" onClick={() => { setForecasts(null); setError(null); }}
                data-track-event="cta_click" data-track-label="new_forecast" data-track-section="playground">
                GENERATE NEW FORECAST
              </Button>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-ink-muted" style={{ marginBottom: "30px" }}>
            The blue line indicates the input data, the purple line indicates the forecasted values, and the shaded area represents the confidence interval.
          </p>

          {/* Divider */}
          <div style={{ height: "1px", backgroundColor: "#222121", marginBottom: "20px" }} />

          {/* Series tabs */}
          {seriesIds.length > 1 && (
            <div style={{ display: "flex", gap: "4px", marginBottom: "12px", justifyContent: "flex-end" }}>
              {seriesIds.map((id) => (
                <button
                  key={id}
                  onClick={() => setSelectedSeries(id)}
                  style={{
                    fontFamily: "Supply", fontSize: "11px", padding: "4px 14px",
                    border: "1px solid #222121",
                    background: selectedSeries === id ? "#222121" : "transparent",
                    color: selectedSeries === id ? "#ffffff" : "var(--foreground)",
                    cursor: "pointer",
                    fontWeight: 500,
                  }}
                >
                  {id}
                </button>
              ))}
            </div>
          )}

          <div className="h-px bg-border" />
        </div>

        {/* Chart — fills remaining height */}
        <div className="flex-1 min-h-0" style={{ padding: "16px 30px 30px 30px" }}>
          {activeChart && <BlogPostCharts chartConfig={activeChart} fillHeight />}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* ── Full-width static header ── */}
      <div style={{ padding: "15px 30px 0 30px", flexShrink: 0 }}>
        <p className="eyebrow-sm text-ink-muted mb-[30px]">TIME SERIES PLAYGROUND</p>
        <h1 className="font-dot-gothic leading-none" style={{ fontSize: "38px", marginBottom: "16px" }}>
          Playground
        </h1>
        <p className="text-sm text-ink-muted" style={{ marginBottom: "24px" }}>
          Enter the required information below to generate a time series forecast. Adjust the inputs to explore different scenarios and see how changes affect the predicted results.
        </p>
        <p className="text-sm font-medium mb-3">Generate Forecast</p>
        {dividerRow}
      </div>

      {/* ── Two-column body ── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left column — scrollable */}
        <div className="flex-[50] overflow-y-auto border-r border-border" style={{ padding: "0 30px 40px 30px" }}>

        {/* ── Section 1: Data Setup ── */}
        <div>
          {dividerRow}
          <SectionHeader number={1} title="Data Setup" open={sec1Open} onToggle={() => setSec1Open(!sec1Open)} />
          {dividerRow}
          {sec1Open && (
            <div className="space-y-4 py-4">
              {/* Historical data upload */}
              <FieldRow label="HISTORICAL DATA" field="historical_data" activeInfo={activeInfo} onInfo={handleInfo}>
                <UploadArea file={historicalFile} inputRef={historicalInputRef} onFile={setHistoricalFile} />
              </FieldRow>

              {/* Sample CSVs */}
              <div>
                <p className="text-xs text-ink-muted mb-2">Download sample CSV files to try the playground.</p>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_CSVS.map((csv) => (
                    <Button
                      key={csv.url}
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        track({ event: "example_dataset_downloaded", properties: { dataset: csv.label } });
                        try {
                          const res = await fetch(csv.url);
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url; a.download = csv.url.split("/").pop() ?? `${csv.label}.csv`; a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 100);
                        } catch { window.open(csv.url, "_blank", "noopener,noreferrer"); }
                      }}
                      data-track-event="cta_click"
                      data-track-section="playground"
                    >
                      <FileDown className="size-3.5" />
                      {csv.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Future exogenous upload */}
              <FieldRow label="FUTURE EXOGENOUS DATA [OPTIONAL]" field="future_exogenous" activeInfo={activeInfo} onInfo={handleInfo}>
                <UploadArea file={futureFile} inputRef={futureInputRef} onFile={setFutureFile} />
              </FieldRow>

              <FieldRow label="ID" field="id" activeInfo={activeInfo} onInfo={handleInfo}>
                <Input className="bg-muted" value={idColumn} onChange={(e) => setIdColumn(e.target.value)} placeholder="unique_id" />
              </FieldRow>

              <FieldRow label="TIME" field="time" activeInfo={activeInfo} onInfo={handleInfo}>
                <Input className="bg-muted" value={timeColumn} onChange={(e) => setTimeColumn(e.target.value)} placeholder="ds" />
              </FieldRow>

              <FieldRow label="TARGET" field="target" activeInfo={activeInfo} onInfo={handleInfo}>
                <Input className="bg-muted" value={targetColumn} onChange={(e) => setTargetColumn(e.target.value)} placeholder="y" />
              </FieldRow>

              <FieldRow label="DATA SEPARATOR" field="separator" activeInfo={activeInfo} onInfo={handleInfo}>
                <Input className="bg-muted" value={separator} onChange={(e) => setSeparator(e.target.value)} placeholder="," />
              </FieldRow>
            </div>
          )}
        </div>

        {/* ── Section 2: Forecast Configuration ── */}
        <div>
          {dividerRow}
          <SectionHeader number={2} title="Forecast Configuration" open={sec2Open} onToggle={() => setSec2Open(!sec2Open)} />
          {dividerRow}
          {sec2Open && (
            <div className="space-y-4 py-4">
              <FieldRow label="DATA FREQUENCY" field="frequency" activeInfo={activeInfo} onInfo={handleInfo}>
                <Select value={frequency} onValueChange={setFrequency}>
                  <SelectTrigger className="w-full bg-muted"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FREQUENCY_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldRow>

              <SliderField
                label="FORECAST HORIZON"
                field="horizon"
                min={0} max={100}
                value={horizon}
                onChange={setHorizon}
                activeInfo={activeInfo}
                onInfo={handleInfo}
              />

              <SliderField
                label="CONFIDENCE INTERVAL"
                field="confidence"
                min={0} max={100}
                value={confidenceLevel}
                onChange={setConfidenceLevel}
                activeInfo={activeInfo}
                onInfo={handleInfo}
              />

              <FieldRow label="MODEL SELECTION" field="model" activeInfo={activeInfo} onInfo={handleInfo}>
                <Select value={model} onValueChange={setModel}>
                  <SelectTrigger className="w-full bg-muted"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="timegpt-1">Timegpt-1</SelectItem>
                    <SelectItem value="timegpt-1-long-horizon">Timegpt-1 Long Horizon</SelectItem>
                  </SelectContent>
                </Select>
              </FieldRow>
            </div>
          )}
        </div>

        {/* ── Section 3: Advanced Settings ── */}
        <div>
          {dividerRow}
          <SectionHeader number={3} title="Advanced Settings (Optional)" open={sec3Open} onToggle={() => setSec3Open(!sec3Open)} />
          {dividerRow}
          {sec3Open && (
            <div className="space-y-4 py-4">
              <SliderField
                label="FINE-TUNE STEPS"
                field="finetune_steps"
                min={0} max={100}
                value={finetuneSteps}
                onChange={setFinetuneSteps}
                activeInfo={activeInfo}
                onInfo={handleInfo}
              />

              <FieldRow label="FINE-TUNE DEPTH" field="finetune_depth" activeInfo={activeInfo} onInfo={handleInfo}>
                <Select value={finetuneDepth} onValueChange={setFinetuneDepth}>
                  <SelectTrigger className="w-full bg-muted"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((d) => (
                      <SelectItem key={d} value={String(d)}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldRow>

              <FieldRow label="FINE-TUNE LOSS" field="finetune_loss" activeInfo={activeInfo} onInfo={handleInfo}>
                <Select value={lossFunction} onValueChange={setLossFunction}>
                  <SelectTrigger className="w-full bg-muted"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["default", "mae", "mse", "rmse", "mape", "smape"].map((v) => (
                      <SelectItem key={v} value={v}>{v === "default" ? "Default" : v.toUpperCase()}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldRow>
            </div>
          )}
        </div>

        {/* ── Section 4: API Key ── */}
        <div>
          {dividerRow}
          <SectionHeader number={4} title="API Key" open={sec4Open} onToggle={() => setSec4Open(!sec4Open)} />
          {dividerRow}
          {sec4Open && (
            <div className="space-y-4 py-4">
              <FieldRow label="API KEY" field="api_key" activeInfo={activeInfo} onInfo={handleInfo}>
                <Select value={selectedKey} onValueChange={setSelectedKey}>
                  <SelectTrigger className="w-full bg-muted">
                    <SelectValue placeholder="Select an API key" />
                  </SelectTrigger>
                  <SelectContent>
                    {keys.length === 0 ? (
                      <SelectItem value="__none__" disabled>No keys — create one in API Keys</SelectItem>
                    ) : (
                      keys.map((key) => (
                        <SelectItem key={key.id} value={key.value}>{truncateKey(key.value)}</SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </FieldRow>
            </div>
          )}
        </div>

        {dividerRow}

        {/* Error */}
        {error && (
          <div className="mt-4 p-3 text-sm border border-destructive bg-destructive/10 text-destructive">
            {error}
          </div>
        )}

        {/* Generate button */}
        <div style={{ marginTop: "24px" }}>
          <Button
            className="w-full"
            onClick={handleGenerate}
            disabled={(!DEV_BYPASS && (!selectedKey || !historicalFile)) || forecasting}
            data-track-event="forecast_generated"
            data-track-section="playground"
          >
            {forecasting ? <Loader2 className="animate-spin size-4 mr-2" /> : null}
            GENERATE FORECAST
          </Button>
        </div>
        </div>

        {/* Right column — static */}
        <div
          className="overflow-hidden flex-[50]"
          style={{ padding: "15px 30px 40px 30px" }}
        >
        {activeInfo !== "default" ? (
          <InfoPanel infoKey={activeInfo} />
        ) : (
          <DefaultPanel />
        )}
        </div>
      </div>
    </div>
  );
}
