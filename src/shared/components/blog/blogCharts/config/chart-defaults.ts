export const CHART_DEFAULTS = {
  GRID_COLOR: "var(--grid-chart-color)",
  GRID_CARTESIAN: "3 3",
  MAX_CHART_DATA_POINTS: 600,
  // Default color palette (will cycle through these), verified that all colors applies well to the charts
  // Reference in blog repo https://github.com/Nixtla/blog/blob/main/blogCharts/configSchema.md
  DEFAULT_COLORS: [
    "chart-1",
    "chart-2",
    "chart-3",
    "chart-4",
    "chart-5",
    "chart-6",
    "chart-7",
    "chart-8",
  ],
  // Series
  SERIES_STROKE_WIDTH: 2,
  SERIES_SHOW_DOTS: false,
  SERIES_DOT_SIZE: 2,
  SERIES_DEFAULT_COLOR: "chart-1",
  SERIES_Z_INDEX: 0,
  // Thresholds
  THRESHOLD_COLUMN: "isThreshold",
  THRESHOLD_LABEL: "Threshold",
  THRESHOLD_COLOR: "bg-purple-500",
  THRESHOLD_STROKE_DASH: "5 5",
  THRESHOLD_STROKE_WIDTH: 2,
  // Anomalies
  ANOMALY_COLOR: "bg-red-500",
  ANOMALY_MARKER: "cross",
  ANOMALY_SIZE: 4,
  ANOMALY_LABEL: "Anomaly Detected",
  // Domain calculation
  DOMAIN_PADDING_PERCENT: 0.05,
  // Fallback
  FALLBACK_COLOR: "#8884d8",
  // Axis
  DEFAULT_X_AXIS_KEY: "date",
  DEFAULT_Y_AXIS_LABEL: "Value",
  X_AXIS_STYLE: { fontSize: "12px", fontFamily: "Supply" },
  Y_AXIS_STYLE: {
    fontSize: "12px",
  },
  Y_AXIS_LABEL_STYLE: (
    axisConfig: { yAxisLabel: string },
    chartGridColor: string
  ) => ({
    value: axisConfig.yAxisLabel,
    angle: -90,
    position: "insideLeft" as const,
    fill: chartGridColor,
    style: { textAnchor: "middle" as const },
    fontFamily: "Supply",
    fontSize: "12px",
    offset: 0,
  }),
  GRID_COLUMNS_MAP: {
    1: "grid-cols-1",
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-2 md:grid-cols-3",
    4: "grid-cols-3 md:grid-cols-4",
    5: "grid-cols-3 md:grid-cols-5",
    6: "grid-cols-3 md:grid-cols-6",
  } as Record<number, string>,
  ASPECT_RATIOS: {
    ORIGINAL_RATIO: "aspect-4/3",
    MULTIPLE_RATIO: "aspect-3/4",
    WIDE_RATIO: "aspect-2/1",
  },
};
