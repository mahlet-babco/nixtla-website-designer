import { CHART_DEFAULTS } from "../config/chart-defaults";
import type {
  OrganizedSeries,
  BlogChartDataPoint,
} from "@/shared/types/charts";

interface ChartDomainResult {
  min: number;
  max: number;
  domain: [number | string, string];
}

export function calculateChartDomain(
  data: BlogChartDataPoint[],
  series: OrganizedSeries,
  paddingPercent = CHART_DEFAULTS.DOMAIN_PADDING_PERCENT
): ChartDomainResult | undefined {
  const columns = [
    ...series.lines.map((s) => s.dataKey),
    ...series.areas.flatMap((s) => {
      // Area series may use dataKey as object {high, low} or columns
      const dk = s.dataKey as unknown;
      if (
        typeof dk === "object" &&
        dk !== null &&
        "low" in dk &&
        "high" in dk
      ) {
        const obj = dk as { low: string; high: string };
        return [obj.low, obj.high];
      }
      if (s.columns) {
        return [s.columns.low, s.columns.high];
      }
      return [];
    }),
    ...series.bars.map((s) => s.dataKey),
  ];

  const allValues = data.flatMap((dataPoint) =>
    columns.map((col) => dataPoint[col]).filter((v) => typeof v === "number")
  );

  if (allValues.length === 0) {
    return undefined;
  }

  const min = Math.min(...allValues);
  const max = Math.max(...allValues);

  const isBarsOnly =
    series.bars.length > 0 &&
    series.lines.length === 0 &&
    series.areas.length === 0;

  if (isBarsOnly) {
    const padding = max * paddingPercent;
    return {
      min: 0,
      max,
      domain: [0, `dataMax + ${padding}`],
    };
  }

  const padding = (max - min) * paddingPercent;
  return {
    min,
    max,
    domain: [`dataMin - ${padding}`, `dataMax + ${padding}`],
  };
}
