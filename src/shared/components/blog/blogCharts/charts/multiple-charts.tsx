import { useMemo } from "react";
import { cn } from "@/shared/lib/utils";
import BlogPostCharts from "../blog-post-charts";
import { CHART_DEFAULTS } from "../config/chart-defaults";
import { resolveChartColor } from "../utils/chart-color";
import { normalizeChartKey } from "@/shared/utils/slugify";
import { filterDataForActiveSeries } from "../utils/filter-data-for-active-series";

interface MultipleChartsProps {
  title?: string;
  uniqueSeries?: any[];
  innerCharts?: any[];
  columns: number;
  data: any[];
  xAxis?: any;
  yAxis?: any;
}

const MultipleCharts = ({
  title,
  uniqueSeries = [],
  innerCharts = [],
  columns,
  data,
  xAxis,
  yAxis,
}: MultipleChartsProps) => {
  const seriesColorMap = useMemo(() => {
    const map = new Map();
    const defaultColors = CHART_DEFAULTS.DEFAULT_COLORS || [];

    if (!uniqueSeries || !Array.isArray(uniqueSeries)) {
      return map;
    }

    uniqueSeries.forEach((serie, idx) => {
      if (!serie) return;

      const color =
        serie.color ||
        (defaultColors.length > 0
          ? defaultColors[idx % defaultColors.length]
          : CHART_DEFAULTS.FALLBACK_COLOR);

      map.set(normalizeChartKey(serie.id || serie.name), color);
    });

    return map;
  }, [uniqueSeries]);

  const chartsWithPrefixedNames = useMemo(() => {
    return innerCharts.map((chart, idx) => {
      const filteredData =
        chart.series && data
          ? filterDataForActiveSeries(data, chart.series)
          : data;

      return {
        ...chart,
        filteredData,
        series: (chart.series || []).map((series: any) => {
          const rawType = series.name || series.column;
          const seriesType = normalizeChartKey(rawType);

          const assignedColor =
            series.color ||
            seriesColorMap.get(seriesType) ||
            CHART_DEFAULTS.DEFAULT_COLORS?.[0] ||
            CHART_DEFAULTS.FALLBACK_COLOR;

          return {
            ...series,
            color: assignedColor,
            displayName: series.name,
          };
        }),
      };
    });
  }, [innerCharts, seriesColorMap, data]);

  return (
    <div className="w-full rounded-lg">
      {title && <h4 className="my-3 text-center eyebrow text-ink">{title}</h4>}
      {uniqueSeries.length > 0 && (
        <div className="flex flex-wrap justify-center gap-4">
          {uniqueSeries.map((serie, idx) => {
            if (!serie) return null;

            const serieColor = seriesColorMap.get(
              normalizeChartKey(serie.id || serie.name)
            );

            return (
              <div
                key={serie.id || serie.name || `serie-${idx}`}
                className="flex items-center gap-2"
              >
                <div
                  className="w-3 h-3 rounded-sm"
                  style={{ backgroundColor: resolveChartColor(serieColor) }}
                />
                <span className="text-ink eyebrow-sm">
                  {serie.displayName || serie.name}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div
        className={cn(
          "grid gap-4",
          CHART_DEFAULTS.GRID_COLUMNS_MAP[columns] ||
            "grid-cols-2 md:grid-cols-3"
        )}
      >
        {chartsWithPrefixedNames.map((innerChart, idx) => {
          const key = innerChart.id || `chart-${idx}`;
          const hasTitle = Boolean(innerChart.title);
          const isInFirstRow = idx < columns;

          const chartConfig = {
            ...innerChart,
            data: innerChart.filteredData,
            xAxis: innerChart.xAxis || xAxis,
            yAxis: innerChart.yAxis || yAxis,
          };

          return (
            <div
              key={key}
              className={cn(
                "flex flex-col",
                hasTitle ? "first:pt-4" : "first:pt-0",
                isInFirstRow && hasTitle && "md:pt-4"
              )}
            >
              {innerChart.title && (
                <h5 className="text-center eyebrow-sm text-ink">
                  {innerChart.title}
                </h5>
              )}
              <BlogPostCharts
                chartConfig={chartConfig}
                isMultiple={true}
                columns={columns}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MultipleCharts;
