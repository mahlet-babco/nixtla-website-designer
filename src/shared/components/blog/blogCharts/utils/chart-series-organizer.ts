import type { OrganizedSeries, SeriesConfig } from "@/shared/types/charts";
import { CHART_DEFAULTS } from "../config/chart-defaults";
import { generateSeriesName } from "./chart-name";

interface RawSeriesItem {
  type?: string;
  id?: string;
  column?: string;
  columns?: { high: string; low: string };
  dataKey?: Record<string, string> | string;
  name?: string;
  color?: string;
  strokeWidth?: number;
  showDots?: boolean;
  dotSize?: number;
  zIndex?: number;
  anomaly?: unknown;
  highlight?: unknown;
}

export function organizeSeries(
  series: RawSeriesItem[] | undefined | null
): OrganizedSeries {
  if (!series) {
    return { areas: [], lines: [], bars: [] };
  }

  const sorted = [...series].sort(
    (a, b) =>
      (a.zIndex || CHART_DEFAULTS.SERIES_Z_INDEX) -
      (b.zIndex || CHART_DEFAULTS.SERIES_Z_INDEX)
  );

  let globalColorIndex = 0;

  const mapSeries = (s: RawSeriesItem) => {
    const colorIndex = globalColorIndex++;

    if (s.type === "area") {
      const areaColumns =
        s.columns || (s.dataKey as { high: string; low: string } | undefined);

      if (
        !areaColumns ||
        typeof areaColumns !== "object" ||
        !areaColumns.high ||
        !areaColumns.low
      ) {
        console.warn("⚠️ Area series missing high/low:", s);
        return null;
      }

      const { high, low } = areaColumns;
      const id = s.id || `${low}-${high}`;

      return {
        ...s,
        id,
        columns: areaColumns,
        dataKey: areaColumns,
        name: generateSeriesName(areaColumns, s.name),
        color:
          s.color ||
          CHART_DEFAULTS.DEFAULT_COLORS[
            colorIndex % CHART_DEFAULTS.DEFAULT_COLORS.length
          ],
        strokeWidth: s.strokeWidth ?? CHART_DEFAULTS.SERIES_STROKE_WIDTH,
        showDots: s.showDots ?? CHART_DEFAULTS.SERIES_SHOW_DOTS,
        dotSize: s.dotSize ?? CHART_DEFAULTS.SERIES_DOT_SIZE,
        anomaly: s.anomaly || null,
      };
    }

    if (!s.column) {
      console.warn("⚠️ Line/Bar series missing column:", s);
      return null;
    }

    return {
      ...s,
      id: s.id || s.column,
      column: s.column,
      dataKey: s.column,
      name: generateSeriesName(s.column, s.name),
      color:
        s.color ||
        CHART_DEFAULTS.DEFAULT_COLORS[
          colorIndex % CHART_DEFAULTS.DEFAULT_COLORS.length
        ],
      strokeWidth: s.strokeWidth ?? CHART_DEFAULTS.SERIES_STROKE_WIDTH,
      showDots: s.showDots ?? CHART_DEFAULTS.SERIES_SHOW_DOTS,
      dotSize: s.dotSize ?? CHART_DEFAULTS.SERIES_DOT_SIZE,
      anomaly: s.anomaly || null,
      highlight: s.highlight || null,
    };
  };

  const filterNonNull = (
    items: ReturnType<typeof mapSeries>[]
  ): SeriesConfig[] =>
    items.filter(
      (item): item is NonNullable<typeof item> => item !== null
    ) as SeriesConfig[];

  return {
    areas: filterNonNull(
      sorted.filter((s) => s.type === "area").map(mapSeries)
    ),
    lines: filterNonNull(
      sorted.filter((s) => s.type === "line").map(mapSeries)
    ),
    bars: filterNonNull(sorted.filter((s) => s.type === "bar").map(mapSeries)),
  };
}
