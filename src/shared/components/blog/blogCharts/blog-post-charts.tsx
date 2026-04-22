"use client";

import { useRef } from "react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
} from "recharts";
import useBlogPostCharts from "@/shared/components/blog/blogCharts/hooks/use-blog-post-charts";
import CustomTooltip from "./config/custom-tooltip";
import CustomLegend from "./config/custom-legend";
import CustomYAxisTick from "./config/custom-y-axis-tick";
import { useInViewAnimation } from "@/shared/hooks/use-in-view";
import LineChart from "./charts/line-chart";
import AreaChart from "./charts/area-chart";
import Threshold from "./charts/threshold";
import AreaGradientChart from "./charts/area-gradient-chart";
import HorizontalBarChart from "./charts/horizontal-bar-chart";
import VerticalBarChart from "./charts/vertical-bar-chart";
import { cn } from "@/shared/lib/utils";
import { CHART_DEFAULTS } from "./config/chart-defaults";

interface BlogPostChartsProps {
  chartConfig: Record<string, any>;
  isMultiple?: boolean;
  verticalBarChart?: boolean;
  columns?: number;
  /** When true, fills parent height instead of using aspect ratio. */
  fillHeight?: boolean;
}

export default function BlogPostCharts({
  chartConfig,
  isMultiple = false,
  verticalBarChart = false,
  columns,
  fillHeight = false,
}: BlogPostChartsProps) {
  const chartRef = useRef<HTMLDivElement>(null);

  const chartData = useBlogPostCharts(chartConfig);

  const {
    chartGridColor,
    processedData,
    organizedSeries,
    axisConfig,
    thresholds,
    anomaliesConfig,
    calculateDomain,
    getColor,
    hasData,
    createAnomalyIndicator,
  } = chartData;

  const { hasAnimated } = useInViewAnimation(chartRef, {
    threshold: 0.1,
    once: true,
  });

  const aspectRatio = verticalBarChart
    ? CHART_DEFAULTS.ASPECT_RATIOS.ORIGINAL_RATIO
    : isMultiple && (columns ?? 0) >= 3
      ? CHART_DEFAULTS.ASPECT_RATIOS.MULTIPLE_RATIO
      : CHART_DEFAULTS.ASPECT_RATIOS.WIDE_RATIO;

  if (!hasData) {
    return (
      <div className="w-full p-8 text-center rounded-lg bg-alt">
        <p className="text-ink eyebrow">
          {chartConfig.dataError || "No data available"}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("w-full", fillHeight && "h-full")} ref={chartRef}>
      <div className={cn("w-full", fillHeight && "h-full")}>
        {chartConfig.title && !isMultiple && (
          <h4 className="py-4 text-center eyebrow">{chartConfig.title}</h4>
        )}
        <div
          className={cn(
            "w-full",
            fillHeight ? "h-full" : aspectRatio,
            isMultiple && "pt-4"
          )}
        >
          <ResponsiveContainer width="100%" height="100%">
            {verticalBarChart ? (
              <HorizontalBarChart
                organizedSeries={organizedSeries}
                processedData={processedData}
                chartGridColor={chartGridColor}
                hasAnimated={hasAnimated}
                chartConfig={chartConfig}
                chartData={chartData}
                getColor={getColor}
              />
            ) : (
              <ComposedChart data={processedData}>
                <AreaGradientChart
                  organizedSeries={organizedSeries.areas}
                  getColor={getColor}
                />
                <CartesianGrid
                  strokeDasharray={CHART_DEFAULTS.GRID_CARTESIAN}
                  stroke={CHART_DEFAULTS.GRID_COLOR}
                  vertical
                />
                <XAxis
                  dataKey={axisConfig.xAxisKey}
                  style={CHART_DEFAULTS.X_AXIS_STYLE}
                  height={axisConfig.xAxisLabel ? 60 : undefined}
                  label={
                    axisConfig.xAxisLabel
                      ? {
                          value: axisConfig.xAxisLabel,
                          fill: chartGridColor,
                          dy: 16,
                          fontFamily: "Supply",
                          fontSize: "12px",
                        }
                      : undefined
                  }
                />
                <YAxis
                  style={CHART_DEFAULTS.Y_AXIS_STYLE}
                  tick={
                    isMultiple ? (
                      false
                    ) : (
                      <CustomYAxisTick chartData={chartData} />
                    )
                  }
                  domain={
                    calculateDomain(processedData, organizedSeries, 0.05)
                      ?.domain
                  }
                  label={
                    isMultiple
                      ? undefined
                      : CHART_DEFAULTS.Y_AXIS_LABEL_STYLE(
                          axisConfig,
                          chartGridColor
                        )
                  }
                  hide={isMultiple}
                />
                <Tooltip
                  content={<CustomTooltip chartData={chartData} />}
                  wrapperStyle={{ zIndex: 1000 }}
                  cursor={{ stroke: "var(--ink)" }}
                  {...(isMultiple && {
                    allowEscapeViewBox: { x: false, y: true },
                    position: undefined,
                  })}
                />
                {!isMultiple && (
                  <Legend content={<CustomLegend chartData={chartData} />} />
                )}
                <Threshold thresholds={thresholds} getColor={getColor} />
                <AreaChart organizedSeries={organizedSeries.areas} />
                <LineChart
                  organizedSeries={organizedSeries.lines}
                  getColor={getColor}
                  anomaliesConfig={anomaliesConfig}
                  createAnomalyIndicator={createAnomalyIndicator}
                />
                <VerticalBarChart
                  organizedSeries={organizedSeries.bars}
                  getColor={getColor}
                  processedData={processedData}
                  chartConfig={chartConfig}
                />
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
