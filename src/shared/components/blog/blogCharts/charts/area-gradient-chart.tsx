import type { SeriesConfig } from "@/shared/types/charts";

interface AreaGradientChartProps {
  organizedSeries: SeriesConfig[];
  getColor: (color: string) => string;
}

const AreaGradientChart = ({
  organizedSeries,
  getColor,
}: AreaGradientChartProps) => {
  return (
    <defs>
      {organizedSeries.map((series) => (
        <linearGradient
          key={`gradient-${series.id}`}
          id={`gradient-${series.id}`}
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop
            offset="5%"
            stopColor={getColor(series.color)}
            stopOpacity={0.4}
          />
          <stop
            offset="95%"
            stopColor={getColor(series.color)}
            stopOpacity={0.5}
          />
        </linearGradient>
      ))}
    </defs>
  );
};

export default AreaGradientChart;
