import { CHART_DEFAULTS } from "../config/chart-defaults";

type DataRow = Record<string, unknown>;

interface ChartDataConfig {
  data?: DataRow[];
  series?: SeriesItem[];
  xAxis?:
    | string
    | {
        key?: string;
        dataKey?: string;
        column?: string;
        label?: string;
        type?: string;
      };
}

interface SeriesItem {
  type?: string;
  id?: string;
  columns?: { high?: string; low?: string };
  dataKey?: unknown;
  column?: string;
}

export function processChartData(
  chartConfig: ChartDataConfig | undefined | null,
  maxPoints = CHART_DEFAULTS.MAX_CHART_DATA_POINTS
): DataRow[] {
  if (!chartConfig?.data || !chartConfig?.series) {
    return [];
  }

  let data = chartConfig.data;
  const xAxisRaw = chartConfig.xAxis;
  const xAxisKey =
    typeof xAxisRaw === "string"
      ? xAxisRaw
      : xAxisRaw?.key || xAxisRaw?.dataKey || "ds";

  if (!Array.isArray(data) || data.length === 0) {
    return [];
  }

  const duplicates = detectDuplicateXValues(data, xAxisKey);

  if (duplicates.length > 0) {
    data = mergeDataByXAxis(data, xAxisKey);
  }

  const dataLength = data.length;

  if (dataLength <= maxPoints) {
    const processed = processDataPoints(data, chartConfig.series);
    return processed;
  }

  const bucketSize = Math.ceil(dataLength / maxPoints);
  const simplifiedData = [];

  for (
    let i = 0;
    i < dataLength && simplifiedData.length < maxPoints;
    i += bucketSize
  ) {
    const bucket = data.slice(i, i + bucketSize);

    if (!bucket.length || !bucket[0]) {
      continue;
    }

    const averaged = Object.keys(bucket[0]).reduce<DataRow>((acc, key) => {
      const numericValues = bucket
        .map((b) => b[key])
        .filter((v) => typeof v === "number");

      if (numericValues.length) {
        acc[key] =
          numericValues.reduce((sum, v) => sum + v, 0) / numericValues.length;
      } else {
        acc[key] = bucket[0][key];
      }
      return acc;
    }, {});

    simplifiedData.push(averaged);
  }

  const processed = processDataPoints(simplifiedData, chartConfig.series);
  return processed;
}

function detectDuplicateXValues(data: DataRow[], xAxisKey: string): unknown[] {
  const seen = new Set();
  const duplicates = new Set();

  data.forEach((row) => {
    const xValue = row[xAxisKey];

    if (xValue === undefined || xValue === null) {
      return;
    }

    if (seen.has(xValue)) {
      duplicates.add(xValue);
    }
    seen.add(xValue);
  });

  return Array.from(duplicates);
}

function isAnomalyField(key: string, value: unknown): boolean {
  // Intentionally strict: only matches exact fields "anomaly" or "is_anomaly" (case-insensitive)
  return (
    typeof key === "string" &&
    key.match(/^(is_)?anomaly$/i) !== null &&
    typeof value === "boolean"
  );
}

function mergeDataByXAxis(data: DataRow[], xAxisKey: string): DataRow[] {
  const grouped = new Map();

  data.forEach((row) => {
    if (!row || typeof row !== "object") {
      return;
    }

    const xValue = row[xAxisKey];

    if (!grouped.has(xValue)) {
      const counts: Record<string, number> = {};
      Object.keys(row).forEach((key) => {
        if (typeof row[key] === "number") {
          counts[key] = 1;
        }
      });
      grouped.set(xValue, { ...row, _counts: counts });
    } else {
      const existing = grouped.get(xValue);

      Object.keys(row).forEach((key) => {
        if (key === xAxisKey) return;

        const rowValue = row[key];
        const existingValue = existing[key];

        if (isAnomalyField(key, rowValue)) {
          if (existingValue === undefined || existingValue === null) {
            existing[key] = rowValue;
          } else if (rowValue === true) {
            existing[key] = true;
          } else if (existingValue !== true && rowValue === false) {
            existing[key] = false;
          }
        } else if (typeof rowValue === "number") {
          if (typeof existingValue === "number") {
            const prevCount =
              existing._counts && typeof existing._counts[key] === "number"
                ? existing._counts[key]
                : 1;

            const newCount = prevCount + 1;
            existing[key] = (existingValue * prevCount + rowValue) / newCount;
            existing._counts[key] = newCount;
          } else {
            existing[key] = rowValue;
            existing._counts = existing._counts || {};
            existing._counts[key] = 1;
          }
        } else if (
          (existingValue === null ||
            existingValue === undefined ||
            existingValue === "") &&
          rowValue !== null &&
          rowValue !== undefined &&
          rowValue !== ""
        ) {
          existing[key] = rowValue;
        }
      });

      grouped.set(xValue, existing);
    }
  });

  return Array.from(grouped.values()).map(({ _counts, ...row }) => row);
}

function processDataPoints(data: DataRow[], series: SeriesItem[]): DataRow[] {
  // ✅ Add safety check for empty data or series
  if (!Array.isArray(data) || data.length === 0) {
    return [];
  }

  if (!Array.isArray(series) || series.length === 0) {
    return data;
  }

  return data.map((item) => {
    if (!item || typeof item !== "object") {
      return item;
    }

    const processed = { ...item };

    series.forEach((s) => {
      if (s.type === "area") {
        const { high, low } = s.columns || {};
        if (
          high &&
          low &&
          item[high] !== undefined &&
          item[low] !== undefined &&
          item[high] !== null &&
          item[low] !== null
        ) {
          const id = s.id || `${low}-${high}`;
          processed[`${id}_range`] = [item[low], item[high]];

          if (processed[high] === undefined && item[high] !== null) {
            processed[high] = item[high];
          }
          if (processed[low] === undefined && item[low] !== null) {
            processed[low] = item[low];
          }
        }
      }
    });

    return processed;
  });
}
