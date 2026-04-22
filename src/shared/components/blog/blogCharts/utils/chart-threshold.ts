import { CHART_DEFAULTS } from "../config/chart-defaults";

type DataRow = Record<string, unknown>;

interface ThresholdConfig {
  enabled?: boolean;
  column?: string;
  color?: string;
  strokeDashArray?: string;
  strokeWidth?: number;
  label?: string;
}

interface ChartConfig {
  thresholds?: ThresholdConfig;
  data?: DataRow[];
  xAxis?: string | { key?: string };
}

interface Threshold {
  x: string | number | undefined;
  color: string;
  strokeDashArray: string;
  strokeWidth: number;
  label: string;
}

export function detectThresholds(
  chartConfig: ChartConfig | undefined | null
): Threshold[] {
  if (!chartConfig?.thresholds?.enabled || !chartConfig?.data) {
    return [];
  }

  const thresholdConfig = chartConfig.thresholds;
  const thresholdColumn =
    thresholdConfig.column || CHART_DEFAULTS.THRESHOLD_COLUMN;

  const xAxisKey = resolveXAxisKey(chartConfig.xAxis);

  const thresholds = chartConfig.data
    .filter((item) => item[thresholdColumn] === true)
    .map((item) => ({
      x: item[xAxisKey] as string | number | undefined,
      color: thresholdConfig.color || CHART_DEFAULTS.THRESHOLD_COLOR,
      strokeDashArray:
        thresholdConfig.strokeDashArray || CHART_DEFAULTS.THRESHOLD_STROKE_DASH,
      strokeWidth:
        thresholdConfig.strokeWidth || CHART_DEFAULTS.THRESHOLD_STROKE_WIDTH,
      label: thresholdConfig.label || CHART_DEFAULTS.THRESHOLD_LABEL,
    }));

  return thresholds;
}

function resolveXAxisKey(
  xAxis: string | { key?: string } | undefined | null
): string {
  if (!xAxis) {
    return CHART_DEFAULTS.DEFAULT_X_AXIS_KEY;
  }

  if (typeof xAxis === "string") {
    return xAxis;
  }

  if (typeof xAxis === "object" && xAxis.key) {
    return xAxis.key;
  }

  return CHART_DEFAULTS.DEFAULT_X_AXIS_KEY;
}
