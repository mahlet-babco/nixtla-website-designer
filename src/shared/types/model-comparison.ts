export interface TimeSeriesData {
  dates: string[];
  values: number[];
  freq: string;
}

export interface ComparisonConfig {
  models: string[];
  h: number;
  freq: string;
  n_windows: number;
  level?: number[];
  apiKey: string;
}

export interface ModelResult {
  model: string;
  predictions: number[];
  metrics: {
    mae: number;
    rmse: number;
    mape: number;
    smape: number;
  };
  intervals?: {
    lo80?: number[];
    hi80?: number[];
    lo95?: number[];
    hi95?: number[];
  };
}

export interface ComparisonResults {
  models: ModelResult[];
  actual: number[];
  dates: string[];
  h: number;
  n_windows: number;
}

export interface MetricsResult {
  mae: number;
  rmse: number;
  mape: number;
  smape: number;
}

export interface ChartDataPoint {
  index: number;
  date: string;
  actual?: number;
  [key: string]: number | string | undefined;
}

export interface ChartData {
  points: ChartDataPoint[];
  seriesStart: number;
  cvStart: number;
}
