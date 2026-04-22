import {
  CircleMarkerIcon,
  CrossMarkerIcon,
  DotMarkerIcon,
  TriangleMarkerIcon,
} from "./anomalies-icons";
import { CHART_DEFAULTS } from "./chart-defaults";

interface MarkerProps {
  cx: number;
  cy: number;
  size: number;
  color: string;
  strokeWidth?: number;
}

interface AnomalyConfig {
  enabled?: boolean;
  seriesColumn?: string;
  column?: string;
  size?: number;
  color?: string;
  marker?: string;
}

interface SeriesConfig {
  dataKey?: string;
  column?: string;
  color?: string;
  showDots?: boolean;
  dotSize?: number;
  anomaly?: AnomalyConfig;
}

interface AnomalyMarkersProps {
  cx?: number;
  cy?: number;
  payload?: Record<string, unknown>;
  series: SeriesConfig;
  anomaliesConfig?: AnomalyConfig | null;
  getColor: (color: string | undefined) => string;
}

export const CrossMarker = ({
  cx,
  cy,
  size,
  color,
  strokeWidth = 3,
}: MarkerProps) => (
  <CrossMarkerIcon
    cx={cx}
    cy={cy}
    size={size}
    color={color}
    strokeWidth={strokeWidth}
  />
);

export const CircleMarker = ({
  cx,
  cy,
  size,
  color,
  strokeWidth = 2,
}: MarkerProps) => (
  <CircleMarkerIcon
    cx={cx}
    cy={cy}
    size={size}
    color={color}
    strokeWidth={strokeWidth}
  />
);

export const TriangleMarker = ({
  cx,
  cy,
  size,
  color,
  strokeWidth = 2,
}: MarkerProps) => (
  <TriangleMarkerIcon
    cx={cx}
    cy={cy}
    size={size}
    color={color}
    strokeWidth={strokeWidth}
  />
);

const DotMarker = ({ cx, cy, size, color, strokeWidth = 2 }: MarkerProps) => (
  <DotMarkerIcon
    cx={cx}
    cy={cy}
    size={size}
    color={color}
    strokeWidth={strokeWidth}
  />
);

const AnomalyMarkers = ({
  cx,
  cy,
  payload,
  series,
  anomaliesConfig,
  getColor,
}: AnomalyMarkersProps) => {
  if (cx == null || cy == null) {
    return null;
  }

  if (
    payload?.[series.dataKey as string] === null ||
    payload?.[series.dataKey as string] === undefined
  ) {
    return null;
  }

  const shouldUseTopLevelConfig =
    anomaliesConfig?.enabled !== false &&
    (anomaliesConfig?.seriesColumn === series.dataKey ||
      anomaliesConfig?.seriesColumn === series.column);

  const activeAnomalyConfig = shouldUseTopLevelConfig
    ? anomaliesConfig
    : series.anomaly;

  if (!activeAnomalyConfig) {
    if (series.showDots === true) {
      const dotSize = series.dotSize || 4;
      const lineColor = getColor(series.color);
      return <DotMarker cx={cx} cy={cy} size={dotSize} color={lineColor} />;
    }
    return null;
  }

  const anomalyColumn = activeAnomalyConfig.column || "isAnomaly";
  const anomalyValue = payload?.[anomalyColumn];
  const isAnomaly = anomalyValue === true || anomalyValue === 1;

  if (isAnomaly) {
    const size = activeAnomalyConfig.size ?? CHART_DEFAULTS.ANOMALY_SIZE;
    const anomalyColor = getColor(
      activeAnomalyConfig.color || CHART_DEFAULTS.ANOMALY_COLOR
    );
    const marker = activeAnomalyConfig.marker || CHART_DEFAULTS.ANOMALY_MARKER;

    const markerProps = { cx, cy, size, color: anomalyColor };

    switch (marker.toLowerCase()) {
      case "cross":
        return <CrossMarker {...markerProps} />;
      case "circle":
        return <CircleMarker {...markerProps} />;
      case "triangle":
        return <TriangleMarker {...markerProps} />;
      default:
        return <CrossMarker {...markerProps} />;
    }
  }

  if (series.showDots === true) {
    const dotSize = series.dotSize || 4;
    const lineColor = getColor(series.color);
    return <DotMarker cx={cx} cy={cy} size={dotSize} color={lineColor} />;
  }

  return null;
};

export default AnomalyMarkers;
