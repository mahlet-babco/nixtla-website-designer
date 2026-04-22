import { CHART_DEFAULTS } from "./chart-defaults";

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<Record<string, any>>;
  label?: string;
  chartData?: Record<string, any>;
}

const CustomTooltip = ({
  active,
  payload,
  label,
  chartData,
}: CustomTooltipProps) => {
  if (!active || !payload || !payload.length || !chartData) return null;

  const { renderAnomalyMarker, getColor, anomaliesConfig, organizedSeries } =
    chartData;

  const formatValue = (value: any) => {
    if (Array.isArray(value)) {
      const low =
        value[0] < 1000
          ? value[0].toFixed(2)
          : `${(value[0] / 1000).toFixed(0)}K`;
      const high =
        value[1] < 1000
          ? value[1].toFixed(2)
          : `${(value[1] / 1000).toFixed(0)}K`;
      return `${low} - ${high}`;
    }

    if (typeof value !== "number" || isNaN(value)) {
      return String(value);
    }

    return value < 1000 ? value.toFixed(2) : `${(value / 1000).toFixed(0)}K`;
  };

  const getSeriesColor = (entry: any) => {
    const seriesId = entry.dataKey?.replace("_range", "");

    const allSeries = [
      ...organizedSeries.areas,
      ...organizedSeries.lines,
      ...organizedSeries.bars,
    ];

    const series = allSeries.find((s) => {
      if (s.type === "area" && s.columns) {
        const { low, high } = s.columns;
        const generatedId = `${low}-${high}`;
        return generatedId === seriesId || s.id === seriesId;
      }

      return (
        s.id === seriesId ||
        s.column === entry.dataKey ||
        s.dataKey === entry.dataKey
      );
    });

    if (series?.type === "bar" && series.highlight) {
      const highlightColumn = series.highlight.column || "isHighlight";
      const isHighlighted = payload[0]?.payload?.[highlightColumn] === true;

      if (isHighlighted) {
        return getColor(series.highlight.color);
      }
    }

    if (series?.color) {
      return getColor(series.color);
    }

    return entry.color || entry.stroke || "#8884d8";
  };

  const getAnomalyConfig = () => {
    if (anomaliesConfig && anomaliesConfig.enabled !== false) {
      return {
        ...anomaliesConfig,
        color: anomaliesConfig.color || CHART_DEFAULTS.ANOMALY_COLOR,
        marker: anomaliesConfig.marker || CHART_DEFAULTS.ANOMALY_MARKER,
        size: anomaliesConfig.size ?? CHART_DEFAULTS.ANOMALY_SIZE,
      };
    }

    const lineSeries = organizedSeries.lines.find((s: any) => s.anomaly);
    if (lineSeries?.anomaly) {
      return {
        ...lineSeries.anomaly,
        color: lineSeries.anomaly.color || CHART_DEFAULTS.ANOMALY_COLOR,
        marker: lineSeries.anomaly.marker || CHART_DEFAULTS.ANOMALY_MARKER,
        size: lineSeries.anomaly.size ?? CHART_DEFAULTS.ANOMALY_SIZE,
      };
    }

    return null;
  };

  const getThresholdColor = () => {
    if (chartData?.thresholds?.color) {
      return getColor(chartData.thresholds.color);
    }

    return getColor(CHART_DEFAULTS.THRESHOLD_COLOR);
  };

  const getThresholdLabel = () => {
    return chartData?.thresholds?.label || CHART_DEFAULTS.THRESHOLD_LABEL;
  };

  const anomalyConfig = getAnomalyConfig();
  const anomalyColumn = anomalyConfig?.column || "isAnomaly";
  const anomalyValue = payload[0]?.payload?.[anomalyColumn];
  const isAnomaly = anomalyValue === true || anomalyValue === 1;

  const anomalyColor = anomalyConfig?.color
    ? getColor(anomalyConfig.color)
    : getColor(CHART_DEFAULTS.ANOMALY_COLOR);

  const anomalyLabel = anomalyConfig?.label || CHART_DEFAULTS.ANOMALY_LABEL;

  const thresholdColumn = chartData?.thresholds?.column || "isThreshold";
  const thresholdValue = payload[0]?.payload?.[thresholdColumn];
  const isThreshold = thresholdValue === true;

  const thresholdColor = getThresholdColor();
  const thresholdLabel = getThresholdLabel();

  const validPayload = payload.filter((entry) => {
    if (entry.value === null || entry.value === undefined) {
      return false;
    }

    if (Array.isArray(entry.value)) {
      return (
        entry.value[0] !== null &&
        entry.value[0] !== undefined &&
        entry.value[1] !== null &&
        entry.value[1] !== undefined
      );
    }

    return true;
  });

  if (validPayload.length === 0) return null;

  return (
    <div className="w-auto max-w-52 md:max-w-full p-2 border rounded-lg md:p-4 bg-canvas border-border md:whitespace-nowrap">
      <p className="text-ink eyebrow-sm mb-1 opacity-70">{label}</p>
      {validPayload.map((entry, index) => (
        <div key={index} className="flex items-center gap-2">
          <div
            className="hidden w-4 h-4 rounded-sm md:flex"
            style={{
              backgroundColor: getSeriesColor(entry),
            }}
          />
          <span className="text-sm wrap-break-words text-ink eyebrow">
            {entry.name}: {formatValue(entry.value)}
          </span>
        </div>
      ))}
      {isThreshold && (
        <div className="flex items-center gap-2 pt-2 mt-2 border-t border-t-primary/40">
          <div className="size-3.5 flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14">
              <line
                x1="0"
                y1="7"
                x2="14"
                y2="7"
                stroke={thresholdColor}
                strokeWidth="2"
                strokeDasharray="2 2"
              />
            </svg>
          </div>
          <span
            className="text-ink eyebrow text-[12px]"
            style={{ color: thresholdColor }}
          >
            {thresholdLabel}
          </span>
        </div>
      )}
      {isAnomaly && anomalyConfig && (
        <div
          className={`flex items-center gap-2 mt-2 ${
            isThreshold ? "pt-1" : "border-t border-t-primary/40 pt-2"
          }`}
        >
          <div className="size-3.5 flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14">
              {renderAnomalyMarker(anomalyConfig, anomalyColor, 5)}
            </svg>
          </div>
          <span className="text-ink eyebrow text-[12px]">{anomalyLabel}</span>
        </div>
      )}
    </div>
  );
};

export default CustomTooltip;
