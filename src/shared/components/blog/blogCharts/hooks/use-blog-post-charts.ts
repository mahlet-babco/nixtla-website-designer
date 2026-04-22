import {
  createAnomalyIndicator,
  renderAnomalyMarker,
} from "@/shared/components/blog/blogCharts/utils/chart-anomaly-renderer";
import { extractAxisConfig } from "@/shared/components/blog/blogCharts/utils/chart-axis";
import { resolveChartColor } from "@/shared/components/blog/blogCharts/utils/chart-color";
import { processChartData } from "@/shared/components/blog/blogCharts/utils/chart-data-processor";
import { calculateChartDomain } from "@/shared/components/blog/blogCharts/utils/chart-domain-calculator";
import { organizeSeries } from "@/shared/components/blog/blogCharts/utils/chart-series-organizer";
import { detectThresholds } from "@/shared/components/blog/blogCharts/utils/chart-threshold";
import { filterDataForActiveSeries } from "@/shared/components/blog/blogCharts/utils/filter-data-for-active-series";
import { useMemo } from "react";
import { CHART_DEFAULTS } from "../config/chart-defaults";

const useBlogPostCharts = (chartConfig: Record<string, any>) => {
  const chartGridColor = CHART_DEFAULTS.GRID_COLOR;

  // Process data to add computed fields for area charts
  const processedData = useMemo(() => {
    let data = processChartData(chartConfig);

    // Filter data to only include dates where displayed series have values
    if (chartConfig?.series && data.length > 0) {
      data = filterDataForActiveSeries(data, chartConfig.series);
    }

    return data;
  }, [chartConfig]);

  // Organize series by type and enrich with defaults
  const organizedSeries = useMemo(
    () => organizeSeries(chartConfig?.series),
    [chartConfig?.series]
  );

  // Extract axis configuration
  const axisConfig = useMemo(
    () => extractAxisConfig(chartConfig),
    [chartConfig]
  );

  // Detect threshold markers in data
  const thresholds = useMemo(
    () => detectThresholds(chartConfig),
    [chartConfig]
  );

  const anomaliesConfig = useMemo(
    () => chartConfig?.anomalies || null,
    [chartConfig?.anomalies]
  );

  const getColor = (color: string) => resolveChartColor(color);

  return {
    chartGridColor,
    processedData,
    organizedSeries,
    axisConfig,
    thresholds,
    anomaliesConfig,
    calculateDomain: calculateChartDomain,
    getColor,
    createAnomalyIndicator: createAnomalyIndicator,
    renderAnomalyMarker: renderAnomalyMarker,
    hasData: processedData.length > 0,
  };
};

export default useBlogPostCharts;
