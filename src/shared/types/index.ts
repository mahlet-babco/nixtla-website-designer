/**
 * Central type barrel for shared types used across 2+ modules.
 *
 * Types that are internal to a single module should remain co-located
 * in that module's own types file.
 */

// Model comparison types (used by dashboard/model-comparison modules)
export type {
  TimeSeriesData,
  ComparisonConfig,
  ModelResult,
  ComparisonResults,
  MetricsResult,
  ChartDataPoint,
  ChartData,
} from "./model-comparison";

// Blog chart types (used by blog-charts module and blog post hooks)
export type {
  SeriesConfig,
  OrganizedSeries,
  BlogChartDataPoint,
  AnomalyConfig,
  ChartAxisConfig,
  BlogChartConfig,
  ThresholdConfig,
  ResolvedThreshold,
  TooltipPayloadEntry,
  ChartDataContext,
  MultipleChartConfig,
} from "./charts";

// Blog post types (used by blog pages and hooks)
export type { BlogPost } from "./blog";
