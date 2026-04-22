type DataRow = Record<string, unknown>;

interface FilterSeriesItem {
  type?: string;
  columns?: { high?: string; low?: string };
  column?: string;
  dataKey?: string;
}

export function filterDataForActiveSeries(
  data: DataRow[] | undefined | null,
  series: FilterSeriesItem[] | undefined | null
): DataRow[] {
  if (!data || data.length === 0 || !series || series.length === 0) {
    return data ?? [];
  }

  const activeColumns: string[] = [];

  series.forEach((s) => {
    if (s.type === "area" && s.columns) {
      if (s.columns.high) activeColumns.push(s.columns.high);
      if (s.columns.low) activeColumns.push(s.columns.low);
    } else if (s.column) {
      activeColumns.push(s.column);
    } else if (s.dataKey) {
      activeColumns.push(s.dataKey);
    }
  });

  if (activeColumns.length === 0) {
    return data;
  }

  const hasValidData = (row: DataRow) => {
    return activeColumns.some((col) => {
      const value = row[col];
      return (
        value !== null &&
        value !== undefined &&
        value !== "" &&
        !Number.isNaN(value)
      );
    });
  };

  let firstValidIndex = -1;
  let lastValidIndex = -1;

  for (let i = 0; i < data.length; i++) {
    if (hasValidData(data[i])) {
      firstValidIndex = i;
      break;
    }
  }

  if (firstValidIndex === -1) {
    return [];
  }

  for (let i = data.length - 1; i >= firstValidIndex; i--) {
    if (hasValidData(data[i])) {
      lastValidIndex = i;
      break;
    }
  }

  // Handle single valid data point
  if (firstValidIndex === lastValidIndex) {
    return data.slice(firstValidIndex, firstValidIndex + 1);
  }

  return data.slice(firstValidIndex, lastValidIndex + 1);
}
