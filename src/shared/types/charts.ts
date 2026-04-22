import type React from "react";

/** Series configuration for blog post charts */
export interface SeriesConfig {
  id: string;
  dataKey: string;
  color: string;
  name: string;
  type?: "line" | "bar" | "area";
  column?: string;
  columns?: { low: string; high: string };
  anomaly?: AnomalyConfig | boolean | null;
  highlight?: { column?: string; color: string } | null;
  horizontal?: boolean;
  stackId?: string;
  radius?: [number, number, number, number];
  strokeWidth?: number;
  strokeDashArray?: string;
  showDots?: boolean;
  dotSize?: number;
  zIndex?: number;
  displayName?: string;
}

export interface OrganizedSeries {
  lines: SeriesConfig[];
  areas: SeriesConfig[];
  bars: SeriesConfig[];
}

export interface BlogChartDataPoint {
  [key: string]: unknown;
}

export interface AnomalyConfig {
  enabled?: boolean;
  column?: string;
  series?: string;
  markers?: boolean;
  color?: string;
  marker?: string;
  size?: number;
  label?: string;
}

export interface ChartAxisConfig {
  label?: string;
  dataKey?: string;
  column?: string;
  key?: string;
  type?: string;
  tickFormatter?: (value: number | string) => string;
}

export interface BlogChartConfig {
  title?: string;
  xAxis?: string | ChartAxisConfig;
  yAxis?: string | { label?: string };
  series?: SeriesConfig[];
  anomalies?: AnomalyConfig | null;
  thresholds?: ThresholdConfig;
  data?: BlogChartDataPoint[];
  showLabels?: boolean;
  dataError?: string;
  [key: string]: unknown;
}

export interface ThresholdConfig {
  enabled?: boolean;
  column?: string;
  label?: string;
  color?: string;
  value?: number;
  strokeDashArray?: string;
  strokeWidth?: number;
}

export interface ResolvedThreshold {
  x: string | number | undefined;
  color: string;
  strokeDashArray: string;
  strokeWidth: number;
  label: string;
}

export interface TooltipPayloadEntry {
  name: string;
  value: number | [number, number] | null;
  dataKey: string;
  color?: string;
  stroke?: string;
  payload?: BlogChartDataPoint;
}

export interface ChartDataContext {
  chartGridColor: string;
  processedData: BlogChartDataPoint[];
  organizedSeries: OrganizedSeries;
  axisConfig: { xAxisKey: string; xAxisLabel: string; yAxisLabel: string };
  thresholds: ResolvedThreshold[];
  anomaliesConfig: AnomalyConfig | null;
  calculateDomain: (
    data: BlogChartDataPoint[],
    series: OrganizedSeries,
    paddingPercent?: number,
  ) => { min: number; max: number; domain: [number | string, string] } | undefined;
  getColor: (color: string) => string;
  createAnomalyIndicator: (
    series: Record<string, unknown>,
    anomaliesConfig?: Record<string, unknown> | null,
  ) => (props: Record<string, unknown>) => React.ReactNode;
  renderAnomalyMarker: (
    anomalyConfig: AnomalyConfig | undefined | null,
    anomalyColor: string,
    size: number | undefined | null,
    cx?: number,
    cy?: number,
  ) => React.ReactNode;
  hasData: boolean;
}

export interface MultipleChartConfig {
  id?: string;
  title?: string;
  columns?: number;
  charts?: BlogChartConfig[];
  xAxis?: string | ChartAxisConfig;
  yAxis?: string | { label?: string };
  data?: BlogChartDataPoint[];
  legendConfig?: {
    displaySeries?: Array<SeriesConfig | string>;
  };
}
