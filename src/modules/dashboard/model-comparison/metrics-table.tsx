"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { cn } from "@/shared/lib/utils";
import type { MetricsResult } from "@/shared/types/model-comparison";

interface MetricsTableProps {
  metrics: Record<string, MetricsResult>;
}

type MetricKey = keyof MetricsResult;

const METRIC_ROWS: { key: MetricKey; label: string; description: string }[] = [
  { key: "mae", label: "MAE", description: "Mean Absolute Error" },
  { key: "rmse", label: "RMSE", description: "Root Mean Square Error" },
  {
    key: "mape",
    label: "MAPE",
    description: "Mean Absolute Percentage Error (%)",
  },
  { key: "smape", label: "sMAPE", description: "Symmetric MAPE (%)" },
];

function formatModelLabel(model: string): string {
  switch (model) {
    case "timegpt-1":
      return "TimeGPT-1";
    case "timegpt-1-long-horizon":
      return "TimeGPT-1 LH";
    default:
      return model;
  }
}

function findBestModel(
  metrics: Record<string, MetricsResult>,
  key: MetricKey
): string | null {
  const models = Object.keys(metrics);
  if (models.length === 0) return null;

  let best = models[0];
  for (const model of models.slice(1)) {
    if (metrics[model][key] < metrics[best][key]) {
      best = model;
    }
  }
  return best;
}

function findOverallBest(
  metrics: Record<string, MetricsResult>
): string | null {
  const models = Object.keys(metrics);
  if (models.length <= 1) return null; // no comparison possible

  // Score: number of metrics where this model wins
  const scores: Record<string, number> = {};
  for (const model of models) scores[model] = 0;

  for (const row of METRIC_ROWS) {
    const best = findBestModel(metrics, row.key);
    if (best) scores[best]++;
  }

  // Model with highest score
  let overall = models[0];
  for (const model of models.slice(1)) {
    if (scores[model] > scores[overall]) overall = model;
  }
  return overall;
}

function formatValue(value: number, key: MetricKey): string {
  if (key === "mape" || key === "smape") {
    return `${value.toFixed(2)}%`;
  }
  if (value >= 1000) {
    return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return value.toFixed(4);
}

export function MetricsTable({ metrics }: MetricsTableProps) {
  const models = Object.keys(metrics);
  const overallBest = findOverallBest(metrics);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Metrics Comparison</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[140px]">Metric</TableHead>
              {models.map((model) => (
                <TableHead key={model} className="text-right">
                  <div className="flex flex-col items-end gap-1">
                    <span>{formatModelLabel(model)}</span>
                    {model === overallBest && (
                      <Badge
                        variant="outline"
                        className="text-[0.625rem] px-1.5 py-0 text-success border-success/40 bg-success/5"
                      >
                        Best Model
                      </Badge>
                    )}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {METRIC_ROWS.map((row) => {
              const bestModel = findBestModel(metrics, row.key);
              return (
                <TableRow key={row.key}>
                  <TableCell className="font-medium">
                    <div>
                      <span className="font-mono text-sm">{row.label}</span>
                      <p className="text-[0.625rem] text-ink-muted font-normal">
                        {row.description}
                      </p>
                    </div>
                  </TableCell>
                  {models.map((model) => {
                    const isBest = model === bestModel && models.length > 1;
                    return (
                      <TableCell
                        key={model}
                        className={cn(
                          "text-right font-mono text-sm",
                          isBest && "bg-success/10 text-success font-semibold"
                        )}
                      >
                        {formatValue(metrics[model][row.key], row.key)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {models.length === 1 && (
          <p className="mt-3 text-center">
            Run both models to compare side-by-side and see which performs
            better.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
