import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import CustomTooltip from "../config/custom-tooltip";
import { CHART_DEFAULTS } from "../config/chart-defaults";
import type {
  BlogChartDataPoint,
  OrganizedSeries,
  BlogChartConfig,
  ChartDataContext,
  SeriesConfig,
} from "@/shared/types/charts";

interface HorizontalBarChartProps {
  hasAnimated: boolean;
  processedData: BlogChartDataPoint[];
  organizedSeries: OrganizedSeries;
  chartGridColor: string;
  chartConfig: BlogChartConfig;
  chartData: ChartDataContext;
  getColor: (color: string) => string;
}

const HorizontalBarChart = ({
  hasAnimated,
  processedData,
  organizedSeries,
  chartGridColor,
  chartConfig,
  chartData,
  getColor,
}: HorizontalBarChartProps) => {
  const getYAxisKey = () => {
    if (!processedData || processedData.length === 0) {
      return "category";
    }

    const firstRow = processedData[0];
    const barDataKey = organizedSeries.bars[0]?.dataKey;

    const categoryColumn = Object.keys(firstRow).find(
      (key) => key !== barDataKey && typeof firstRow[key] === "string"
    );

    return categoryColumn || Object.keys(firstRow)[0] || "category";
  };

  return (
    <BarChart
      data={hasAnimated ? processedData : []}
      layout="vertical"
      {...({ animationBegin: 0, animationDuration: 1500 } as any)}
    >
      <CartesianGrid
        strokeDasharray="3 3"
        stroke={CHART_DEFAULTS.GRID_COLOR}
        vertical
      />
      <XAxis type="number" tick={{ fontSize: 12, fill: chartGridColor }} />
      <YAxis
        dataKey={getYAxisKey()}
        type="category"
        stroke={chartGridColor}
        tick={{ fontSize: 12, fill: chartGridColor }}
        width={80}
      />
      <Tooltip
        content={<CustomTooltip chartData={chartData} />}
        cursor={{
          fill: "var(--info)",
          opacity: 0.15,
        }}
      />
      {organizedSeries.bars.map((series: SeriesConfig) => (
        <Bar
          key={series.id}
          dataKey={series.dataKey}
          fill={getColor(series.color)}
          name={series.name}
          maxBarSize={120}
          radius={4}
        >
          {series.highlight &&
            processedData.map((entry, index) => {
              const highlightColumn = series.highlight?.column || "isHighlight";
              const isHighlighted = entry[highlightColumn] === true;
              return (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    isHighlighted
                      ? getColor(series.highlight?.color ?? series.color)
                      : getColor(series.color)
                  }
                />
              );
            })}
          {chartConfig.showLabels && (
            <LabelList
              dataKey={series.dataKey}
              position="right"
              style={{
                fill: "var(--info)",
                fontSize: "12px",
                fontWeight: "bold",
              }}
            />
          )}
        </Bar>
      ))}
    </BarChart>
  );
};

export default HorizontalBarChart;
