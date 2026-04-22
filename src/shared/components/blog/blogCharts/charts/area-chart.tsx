import { Area } from "recharts";
import type { SeriesConfig } from "@/shared/types/charts";

interface AreaChartProps {
  organizedSeries: SeriesConfig[];
}

const AreaChart = ({ organizedSeries }: AreaChartProps) => {
  return organizedSeries.map((series) => (
    <Area
      key={series.id}
      type="monotone"
      dataKey={`${series.id}_range`}
      stroke="none"
      fill={`url(#gradient-${series.id})`}
      name={series.name}
    />
  ));
};

export default AreaChart;
