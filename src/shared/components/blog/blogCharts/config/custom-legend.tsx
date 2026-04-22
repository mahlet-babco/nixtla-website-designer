import { CHART_DEFAULTS } from "@/shared/components/blog/blogCharts/config/chart-defaults";

interface CustomLegendProps {
  chartData: Record<string, any>;
}

const CustomLegend = ({ chartData }: CustomLegendProps) => {
  const { getColor, renderAnomalyMarker, anomaliesConfig, organizedSeries } =
    chartData;

  const series = [...organizedSeries.areas, ...organizedSeries.lines];

  const thresholds = chartData?.thresholds;
  const showThreshold = thresholds?.enabled;

  const getAnomalyConfig = () => {
    if (anomaliesConfig?.enabled !== false && anomaliesConfig) {
      return {
        ...anomaliesConfig,
        color: anomaliesConfig?.color || CHART_DEFAULTS.ANOMALY_COLOR,
        marker: anomaliesConfig?.marker || CHART_DEFAULTS.ANOMALY_MARKER,
        size: anomaliesConfig?.size ?? CHART_DEFAULTS.ANOMALY_SIZE,
        label: anomaliesConfig?.label || CHART_DEFAULTS.ANOMALY_LABEL,
      };
    }

    const anomaly = series.find((s) => s.anomaly)?.anomaly;
    if (anomaly) {
      return {
        ...anomaly,
        color: anomaly.color || CHART_DEFAULTS.ANOMALY_COLOR,
        marker: anomaly.marker || CHART_DEFAULTS.ANOMALY_MARKER,
        size: anomaly.size ?? CHART_DEFAULTS.ANOMALY_SIZE,
        label: anomaly.label || CHART_DEFAULTS.ANOMALY_LABEL,
      };
    }

    return null;
  };

  const getThresholdColor = () => {
    if (thresholds?.color) {
      return getColor(thresholds.color);
    }
    return getColor(CHART_DEFAULTS.THRESHOLD_COLOR);
  };

  const getThresholdLabel = () => {
    return thresholds?.label || CHART_DEFAULTS.THRESHOLD_LABEL;
  };

  const anomalyConfig = getAnomalyConfig();
  const hasAnomalies = anomalyConfig ? true : false;

  const anomalyColor = getColor(
    anomalyConfig?.color || CHART_DEFAULTS.ANOMALY_COLOR
  );

  const thresholdColor = getThresholdColor();
  const thresholdLabel = getThresholdLabel();

  return (
    <div className="flex flex-wrap justify-center gap-4">
      {series?.map((entry) => (
        <div
          key={`${entry.id}-${entry.name}`}
          className="flex items-center gap-2"
        >
          {entry.type === "area" ? (
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              className="rounded-md"
            >
              <defs>
                <linearGradient
                  id={`legend-gradient-${entry.id}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor={getColor(entry.color)}
                    stopOpacity={0.4}
                  />
                  <stop
                    offset="95%"
                    stopColor={getColor(entry.color)}
                    stopOpacity={0.2}
                  />
                </linearGradient>
              </defs>
              <rect
                width="12"
                height="12"
                fill={`url(#legend-gradient-${entry.id})`}
                stroke={getColor(entry.color)}
                strokeWidth="2"
              />
            </svg>
          ) : (
            <div
              className="w-3 h-3 rounded-md"
              style={{ backgroundColor: getColor(entry.color) }}
            />
          )}
          <span className="text-[10px] text-ink font-supply uppercase">
            {entry.name}
          </span>
        </div>
      ))}
      {hasAnomalies && (
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 14 14">
            {renderAnomalyMarker(anomalyConfig, anomalyColor, 5)}
          </svg>
          <span className="text-ink font-supply text-[10px]">
            {anomalyConfig.label || "Anomalies"}
          </span>
        </div>
      )}
      {showThreshold && (
        <div className="flex items-center gap-2">
          <svg width="20" height="12" viewBox="0 0 20 12">
            <line
              x1="0"
              y1="6"
              x2="20"
              y2="6"
              stroke={thresholdColor}
              strokeWidth={2}
              strokeDasharray={"4 4"}
            />
          </svg>
          <span className="text-ink font-supply text-[10px]">
            {thresholdLabel}
          </span>
        </div>
      )}
    </div>
  );
};

export default CustomLegend;
