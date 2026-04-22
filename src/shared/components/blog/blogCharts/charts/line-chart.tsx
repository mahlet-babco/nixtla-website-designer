import { Line } from "recharts";
import type { SeriesConfig } from "@/shared/types/charts";

interface LineChartProps {
  organizedSeries: SeriesConfig[];
  getColor: (color: string) => string;
   
  anomaliesConfig: any;
   
  createAnomalyIndicator: (...args: any[]) => any;
}

const LineChart = ({
  organizedSeries,
  getColor,
  anomaliesConfig,
  createAnomalyIndicator,
}: LineChartProps) => {
  return organizedSeries.map((series) => (
    <Line
      key={series.id}
      type="linear"
      dataKey={series.dataKey}
      stroke={getColor(series.color)}
      strokeWidth={series.strokeWidth}
      strokeDasharray={series.strokeDashArray}
      dot={createAnomalyIndicator(series, anomaliesConfig)}
      name={series.name}
      isAnimationActive={false}
      connectNulls={false}
    />
  ));
};

export default LineChart;
