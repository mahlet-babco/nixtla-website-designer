"use client";

import { useState, useCallback } from "react";
import { Badge } from "@/shared/components/ui/badge";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { AlertCircle, GitCompare, Lock } from "lucide-react";
import { useIsNixtlaUser } from "@/shared/hooks/use-is-nixtla-user";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import { computeMetrics } from "@/shared/lib/timegpt-utils";
import { DataInput } from "@/modules/dashboard/model-comparison/data-input";
import { ModelConfig } from "@/modules/dashboard/model-comparison/model-config";
import { ComparisonChart } from "@/modules/dashboard/model-comparison/comparison-chart";
import { MetricsTable } from "@/modules/dashboard/model-comparison/metrics-table";
import type {
  TimeSeriesData,
  ComparisonConfig,
  ModelResult,
  ComparisonResults,
  MetricsResult,
  ChartData,
  ChartDataPoint,
} from "@/shared/types/model-comparison";

// ─── Nixtla API response types ─────────────────────────────────────────────

interface CrossValidationResponse {
  mean: number[];
  sizes: number[];
  /** Original series indices each prediction corresponds to. Use these to extract actuals. */
  idxs: number[];
  intervals?: Record<string, number[]>;
  input_tokens?: number;
  output_tokens?: number;
}

// ─── Access Denied state ───────────────────────────────────────────────────

function AccessDenied() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center px-4">
      <div className="rounded-full bg-surface p-4">
        <Lock className="h-8 w-8 text-ink-muted" />
      </div>
      <div>
        <h2 className="text-lg font-semibold">Internal Tool</h2>
        <p className="text-ink-muted text-sm mt-1 max-w-xs">
          Model Comparison is only available to Nixtla team members. Sign in
          with your @nixtla.io account to access this tool.
        </p>
      </div>
    </div>
  );
}

// ─── Loading skeletons ─────────────────────────────────────────────────────

function ResultsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-[320px] w-full" />
      <Skeleton className="h-[200px] w-full" />
    </div>
  );
}

// ─── Error state ───────────────────────────────────────────────────────────

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 flex items-start gap-3">
      <AlertCircle className="h-4 w-4 text-error shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-medium text-error">Error</p>
        <p className="text-sm text-ink-muted mt-0.5">{message}</p>
      </div>
    </div>
  );
}

// ─── Build chart data from results ────────────────────────────────────────

function buildChartData(
  seriesData: TimeSeriesData,
  results: ComparisonResults & { idxs?: number[] }
): ChartData {
  const { dates, values } = seriesData;
  const { h, n_windows, models: modelResults } = results;
  const cvLength = h * n_windows;
  const idxs: number[] = results.idxs ?? [];

  // Map series index → prediction index for O(1) lookup
  const idxToPredIdx = new Map<number, number>();
  idxs.forEach((seriesIdx, predIdx) => idxToPredIdx.set(seriesIdx, predIdx));

  // First series index that has a CV prediction
  const minCvSeriesIdx =
    idxs.length > 0 ? Math.min(...idxs) : dates.length - cvLength;

  // Show enough history before the CV window for context
  const displayLength = Math.min(dates.length, 4 * cvLength);
  const startIdx = Math.max(
    0,
    minCvSeriesIdx - 2 * cvLength,
    dates.length - displayLength
  );

  const points: ChartDataPoint[] = [];

  for (let i = startIdx; i < dates.length; i++) {
    const point: ChartDataPoint = {
      index: i,
      date: dates[i],
      actual: values[i],
    };

    // Overlay model predictions at their exact positions (using idxs)
    const predIdx = idxToPredIdx.get(i);
    if (predIdx !== undefined) {
      for (const mr of modelResults) {
        if (mr.predictions[predIdx] !== undefined) {
          point[mr.model] = mr.predictions[predIdx];
        }
      }
    }

    points.push(point);
  }

  const cvStart = Math.max(0, minCvSeriesIdx - startIdx);

  return { points, seriesStart: 0, cvStart };
}

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function ModelComparisonPage() {
  const isNixtlaUser = useIsNixtlaUser();
  const { session } = useAuth();

  const [seriesData, setSeriesData] = useState<TimeSeriesData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingModels, setLoadingModels] = useState<string[]>([]);
  const [results, setResults] = useState<ComparisonResults | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDataLoaded = useCallback(
    (dates: string[], values: number[], freq: string) => {
      setSeriesData({ dates, values, freq });
      setResults(null);
      setError(null);
    },
    []
  );

  const handleRun = useCallback(
    async (config: ComparisonConfig) => {
      if (!seriesData) return;

      setLoading(true);
      setError(null);
      setResults(null);
      setLoadingModels([...config.models]);

      const { dates, values } = seriesData;
      const minRequired = config.h * (config.n_windows + 1);

      if (values.length < minRequired) {
        setError(
          `Not enough data. Need at least ${minRequired} points for h=${config.h} with n_windows=${config.n_windows}.`
        );
        setLoading(false);
        setLoadingModels([]);
        return;
      }

      const reqHeaders: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (session?.access_token) {
        reqHeaders["Authorization"] = `Bearer ${session.access_token}`;
      }

      const seriesPayload = { y: values, sizes: [values.length] };

      try {
        const promises = config.models.map(async (model) => {
          const res = await fetch("/api/timegpt/cross-validation", {
            method: "POST",
            headers: reqHeaders,
            body: JSON.stringify({
              apiKey: config.apiKey,
              series: seriesPayload,
              freq: config.freq,
              h: config.h,
              model,
              n_windows: config.n_windows,
              level: config.level,
            }),
          });

          if (!res.ok) {
            const err = await res
              .json()
              .catch(() => ({ error: `HTTP ${res.status}` }));
            throw new Error(
              `${model}: ${(err as Record<string, string>).error || `HTTP ${res.status}`}`
            );
          }

          const data: CrossValidationResponse = await res.json();

          const predictions = data.mean ?? [];
          // idxs maps each prediction position → original series index.
          // Use it to extract the exact actuals that were held out.
          const idxs = data.idxs ?? [];
          const actuals =
            idxs.length === predictions.length
              ? idxs.map((idx) => values[idx])
              : values.slice(-predictions.length);

          // Parse intervals — keys arrive as e.g. "TimeGPT-lo-80" or "lo_80"
          const intervals: ModelResult["intervals"] = {};
          if (data.intervals) {
            for (const [key, arr] of Object.entries(data.intervals)) {
              const k = key.toLowerCase();
              if (k.includes("lo") && k.includes("80")) intervals.lo80 = arr;
              else if (k.includes("hi") && k.includes("80"))
                intervals.hi80 = arr;
              else if (k.includes("lo") && k.includes("95"))
                intervals.lo95 = arr;
              else if (k.includes("hi") && k.includes("95"))
                intervals.hi95 = arr;
            }
          }

          const metrics = computeMetrics(actuals, predictions);

          return {
            model,
            predictions,
            // Store idxs alongside so buildChartData can use them
            idxs,
            actuals,
            metrics,
            intervals,
          } satisfies ModelResult & { idxs: number[]; actuals: number[] };
        });

        const modelResults = await Promise.all(promises);

        // For ComparisonResults.actual use the idxs from the first model (they're the same)
        const firstIdxs = modelResults[0].idxs;
        const actualForResults =
          firstIdxs.length > 0
            ? firstIdxs.map((idx) => values[idx])
            : values.slice(-config.h * config.n_windows);

        const comparisonResults: ComparisonResults = {
          models: modelResults.map(
            ({ idxs: _i, actuals: _a, ...rest }) => rest
          ),
          actual: actualForResults,
          dates,
          h: config.h,
          n_windows: config.n_windows,
        };

        // Stash idxs on results for chart building
        (comparisonResults as ComparisonResults & { idxs: number[] }).idxs =
          firstIdxs;

        setResults(comparisonResults);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "An unexpected error occurred";
        setError(msg);
      } finally {
        setLoading(false);
        setLoadingModels([]);
      }
    },
    [seriesData, session]
  );

  if (!isNixtlaUser) {
    return <AccessDenied />;
  }

  // Prepare chart data and metrics if results exist
  const chartData: ChartData | null =
    results && seriesData
      ? buildChartData(
          seriesData,
          results as ComparisonResults & { idxs?: number[] }
        )
      : null;

  const metricsMap: Record<string, MetricsResult> | null = results
    ? Object.fromEntries(results.models.map((mr) => [mr.model, mr.metrics]))
    : null;

  const modelNames = results?.models.map((m) => m.model) ?? [];

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
      {/* ── Header ───────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <GitCompare className="h-6 w-6 text-ink-muted" />
        <div>
          <div className="flex items-center gap-2">
            <h2 className="heading-card">Model Comparison</h2>
            <Badge variant="outline" className="text-xs">
              Internal
            </Badge>
          </div>
          <p className="text-sm text-ink-muted mt-0.5">
            Cross-validate TimeGPT models on your time series data and compare
            accuracy metrics.
          </p>
        </div>
      </div>

      {/* ── Top panel: Data + Config ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <DataInput onDataLoaded={handleDataLoaded} />
        <ModelConfig
          hasData={!!seriesData}
          detectedFreq={seriesData?.freq}
          onRun={handleRun}
          loading={loading}
        />
      </div>

      {/* ── Loading progress ──────────────────────────────────────────── */}
      {loading && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="animate-spin text-ink-muted">⟳</span>
            <p className="text-sm text-ink-muted">
              Running cross-validation for:{" "}
              <span className="font-medium text-ink">
                {loadingModels.join(", ")}
              </span>
            </p>
          </div>
          <ResultsSkeleton />
        </div>
      )}

      {/* ── Error ─────────────────────────────────────────────────────── */}
      {error && !loading && <ErrorCard message={error} />}

      {/* ── Results ───────────────────────────────────────────────────── */}
      {results && chartData && metricsMap && !loading && (
        <div className="space-y-6">
          <ComparisonChart data={chartData} models={modelNames} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <MetricsTable metrics={metricsMap} />

            {/* Summary card */}
            <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
              <h3 className="text-sm font-semibold">
                Cross-Validation Summary
              </h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-ink-muted">Series length</dt>
                <dd className="font-medium">
                  {seriesData?.values.length ?? "—"} points
                </dd>
                <dt className="text-ink-muted">Horizon (h)</dt>
                <dd className="font-medium">{results.h} steps</dd>
                <dt className="text-ink-muted">CV windows</dt>
                <dd className="font-medium">{results.n_windows}</dd>
                <dt className="text-ink-muted">Eval points</dt>
                <dd className="font-medium">{results.h * results.n_windows}</dd>
                <dt className="text-ink-muted">Models compared</dt>
                <dd className="font-medium">{results.models.length}</dd>
                <dt className="text-ink-muted">Frequency</dt>
                <dd className="font-medium">{seriesData?.freq ?? "—"}</dd>
              </dl>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
