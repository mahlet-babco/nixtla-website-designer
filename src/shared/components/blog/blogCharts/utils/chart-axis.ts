import { CHART_DEFAULTS } from "../config/chart-defaults";
import type { BlogChartConfig, ChartAxisConfig } from "@/shared/types/charts";

export function extractAxisConfig(
  chartConfig: BlogChartConfig | undefined | null
) {
  const xAxisKey =
    typeof chartConfig?.xAxis === "string"
      ? chartConfig.xAxis
      : chartConfig?.xAxis?.dataKey ||
        chartConfig?.xAxis?.column ||
        chartConfig?.xAxis?.key ||
        CHART_DEFAULTS.DEFAULT_X_AXIS_KEY;

  const yAxisLabel =
    typeof chartConfig?.yAxis === "string"
      ? chartConfig.yAxis
      : chartConfig?.yAxis?.label || CHART_DEFAULTS.DEFAULT_Y_AXIS_LABEL;

  const xAxisLabel =
    typeof chartConfig?.xAxis === "object" && chartConfig?.xAxis
      ? (chartConfig.xAxis as ChartAxisConfig).label || ""
      : "";

  return {
    xAxisKey,
    xAxisLabel,
    yAxisLabel,
  };
}
