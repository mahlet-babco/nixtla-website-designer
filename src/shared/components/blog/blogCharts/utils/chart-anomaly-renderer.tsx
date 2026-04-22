import AnomalyMarkers, {
  CircleMarker,
  CrossMarker,
  TriangleMarker,
} from "../config/anomalies-markers";
import { resolveChartColor } from "@/shared/components/blog/blogCharts/utils/chart-color";
import { CHART_DEFAULTS } from "../config/chart-defaults";

interface AnomalyDotProps {
  cx?: number;
  cy?: number;
  payload?: Record<string, unknown>;
  key?: string;
}

interface AnomalyConfig {
  marker?: string;
  size?: number;
  color?: string;
}

export function createAnomalyIndicator(
  series: Record<string, unknown>,
  anomaliesConfig: Record<string, unknown> | null = null
) {
  const DotRenderer = (props: AnomalyDotProps) => {
    const { cx, cy, payload, key } = props;

    return (
      <g key={key}>
        <AnomalyMarkers
          cx={cx}
          cy={cy}
          payload={payload}
          series={series}
          anomaliesConfig={anomaliesConfig}
          getColor={resolveChartColor}
        />
      </g>
    );
  };

  DotRenderer.displayName = `AnomalyDot-${series.id}`;
  return DotRenderer;
}

export function renderAnomalyMarker(
  anomalyConfig: AnomalyConfig | undefined | null,
  anomalyColor: string,
  size: number | undefined | null,
  cx = 7,
  cy = 7
) {
  if (!anomalyConfig) {
    return null;
  }

  const marker = anomalyConfig.marker || CHART_DEFAULTS.ANOMALY_MARKER;
  const markerSize = size ?? anomalyConfig.size ?? CHART_DEFAULTS.ANOMALY_SIZE;
  const markerProps = { cx, cy, size: markerSize, color: anomalyColor };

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
