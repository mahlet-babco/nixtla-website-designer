import { Bar, Cell, LabelList } from "recharts";
import type {
  SeriesConfig,
  BlogChartDataPoint,
  BlogChartConfig,
} from "@/shared/types/charts";

interface VerticalBarChartProps {
  organizedSeries: SeriesConfig[];
  getColor: (color: string) => string;
  processedData: BlogChartDataPoint[];
  chartConfig: BlogChartConfig;
}

const VerticalBarChart = ({
  organizedSeries,
  getColor,
  processedData,
  chartConfig,
}: VerticalBarChartProps) => {
  return organizedSeries.map((series) => (
    <Bar
      key={series.id}
      dataKey={series.dataKey}
      fill={getColor(series.color)}
      name={series.name}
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
          formatter={(value) => {
            if (value == null) return "";
            const num = Number(value);
            if (isNaN(num)) return "";
            return num % 1 === 0 ? num.toString() : num.toFixed(2);
          }}
          position="top"
          style={{
            fill: "var(--info)",
            fontSize: "12px",
            fontFamily: "Supply",
          }}
        />
      )}
    </Bar>
  ));
};

export default VerticalBarChart;
