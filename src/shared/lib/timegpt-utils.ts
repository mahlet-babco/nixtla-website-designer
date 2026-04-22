import Papa from "papaparse";
import * as XLSX from "xlsx";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ParsedTimeSeries {
  dates: string[];
  values: number[];
  detectedFreq: string;
  rawContent?: string; // raw text content (CSV/JSON/TXT only, not Excel)
  columns?: string[];  // detected column names
  sampleRows?: string; // first 5 lines of raw content
}

export interface MetricsResult {
  mae: number;
  rmse: number;
  mape: number;
  smape: number;
}

// ─── Column detection helpers ─────────────────────────────────────────────────

const DATE_COL_KEYWORDS = ["date", "time", "timestamp", "ds", "datetime", "period"];
const VALUE_COL_KEYWORDS = ["value", "y", "target", "sales", "demand", "quantity", "amount", "count", "revenue", "price"];

function detectDateColumn(headers: string[]): number {
  const lower = headers.map((h) => h.toLowerCase().trim());
  for (const kw of DATE_COL_KEYWORDS) {
    const idx = lower.findIndex((h) => h === kw || h.includes(kw));
    if (idx !== -1) return idx;
  }
  return 0; // fallback: first column
}

function detectValueColumn(headers: string[], dateIndex: number): number {
  const lower = headers.map((h) => h.toLowerCase().trim());
  for (const kw of VALUE_COL_KEYWORDS) {
    const idx = lower.findIndex((h, i) => i !== dateIndex && (h === kw || h.includes(kw)));
    if (idx !== -1) return idx;
  }
  // fallback: first non-date column (callers enforce headers.length >= 2)
  return Math.max(0, headers.findIndex((_, i) => i !== dateIndex));
}

// ─── Parse File ───────────────────────────────────────────────────────────────

/**
 * Parse an uploaded file into time series dates and values.
 * Supports CSV, TXT (comma/tab delimited), JSON, XLSX, XLS.
 */
export async function parseFile(file: File): Promise<ParsedTimeSeries> {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (extension === "xlsx" || extension === "xls") {
    return parseExcel(file);
  }

  if (extension === "json") {
    return parseJSON(file);
  }

  // CSV or TXT
  return parseCSVFile(file);
}

async function parseCSVFile(file: File): Promise<ParsedTimeSeries> {
  const text = await file.text();
  const result = parseCSVText(text);
  return {
    ...result,
    rawContent: text,
    sampleRows: text.split('\n').slice(0, 5).join('\n'),
  };
}

export function parseCSVText(text: string): ParsedTimeSeries {
  const result = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    throw new Error(`Failed to parse CSV: ${result.errors[0].message}`);
  }

  const headers = result.meta.fields ?? [];
  if (headers.length < 2) {
    throw new Error("File must have at least two columns (date and value).");
  }

  const dateIdx = detectDateColumn(headers);
  const valueIdx = detectValueColumn(headers, dateIdx);
  const dateKey = headers[dateIdx];
  const valueKey = headers[valueIdx];

  const dates: string[] = [];
  const values: number[] = [];

  for (const row of result.data) {
    const dateVal = row[dateKey]?.trim();
    const numVal = parseFloat(row[valueKey]);
    if (dateVal && !isNaN(numVal)) {
      dates.push(dateVal);
      values.push(numVal);
    }
  }

  if (dates.length === 0) {
    throw new Error("No valid rows found in the file.");
  }

  const detectedFreq = detectFrequency(dates);
  return { dates, values, detectedFreq, columns: headers };
}

async function parseExcel(file: File): Promise<ParsedTimeSeries> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    header: 0,
    raw: false,
    dateNF: "yyyy-mm-dd",
  });

  if (rows.length === 0) throw new Error("Excel file is empty.");

  const headers = Object.keys(rows[0]);
  if (headers.length < 2) throw new Error("File must have at least two columns.");

  const dateIdx = detectDateColumn(headers);
  const valueIdx = detectValueColumn(headers, dateIdx);
  const dateKey = headers[dateIdx];
  const valueKey = headers[valueIdx];

  const dates: string[] = [];
  const values: number[] = [];

  for (const row of rows) {
    const dateVal = String(row[dateKey] ?? "").trim();
    const numVal = parseFloat(String(row[valueKey] ?? ""));
    if (dateVal && !isNaN(numVal)) {
      dates.push(dateVal);
      values.push(numVal);
    }
  }

  if (dates.length === 0) throw new Error("No valid rows found in the Excel file.");

  const detectedFreq = detectFrequency(dates);
  return { dates, values, detectedFreq, columns: headers };
}

async function parseJSON(file: File): Promise<ParsedTimeSeries> {
  const text = await file.text();
  const data = JSON.parse(text);

  // Support array of objects or { dates, values } object
  if (Array.isArray(data)) {
    const headers = Object.keys(data[0] ?? {});
    if (headers.length < 2) throw new Error("JSON objects must have at least two fields.");

    const dateIdx = detectDateColumn(headers);
    const valueIdx = detectValueColumn(headers, dateIdx);
    const dateKey = headers[dateIdx];
    const valueKey = headers[valueIdx];

    const dates: string[] = [];
    const values: number[] = [];

    for (const row of data) {
      const dateVal = String(row[dateKey] ?? "").trim();
      const numVal = parseFloat(row[valueKey]);
      if (dateVal && !isNaN(numVal)) {
        dates.push(dateVal);
        values.push(numVal);
      }
    }

    const detectedFreq = detectFrequency(dates);
    return {
      dates,
      values,
      detectedFreq,
      rawContent: text,
      sampleRows: text.slice(0, 500),
      columns: headers,
    };
  }

  // Already structured
  if (data.dates && data.values) {
    const detectedFreq = data.freq ?? detectFrequency(data.dates);
    return {
      dates: data.dates,
      values: data.values,
      detectedFreq,
      rawContent: text,
      sampleRows: text.slice(0, 500),
    };
  }

  throw new Error("Unsupported JSON format. Expected an array of objects or { dates, values }.");
}

// ─── Frequency Detection ──────────────────────────────────────────────────────

/**
 * Infer frequency from an array of date strings.
 * Returns Nixtla frequency codes: 'H', 'D', 'W', 'M', 'Y'.
 */
export function detectFrequency(dates: string[]): string {
  if (dates.length < 2) return "D";

  const parseDate = (s: string): Date => {
    const d = new Date(s);
    return isNaN(d.getTime()) ? new Date(s.replace(/-/g, "/")) : d;
  };

  const first = parseDate(dates[0]);
  const second = parseDate(dates[1]);
  const diffMs = Math.abs(second.getTime() - first.getTime());
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = diffHours / 24;

  if (diffHours < 2) return "H";          // Hourly
  if (diffDays < 2) return "D";           // Daily
  if (diffDays < 10) return "W";          // Weekly
  if (diffDays < 45) return "M";          // Monthly
  return "Y";                             // Yearly
}

// ─── Metrics ──────────────────────────────────────────────────────────────────

/**
 * Compute forecast accuracy metrics comparing actual vs predicted arrays.
 */
export function computeMetrics(actual: number[], predicted: number[]): MetricsResult {
  const n = Math.min(actual.length, predicted.length);
  if (n === 0) return { mae: 0, rmse: 0, mape: 0, smape: 0 };

  let sumAE = 0;
  let sumSE = 0;
  let sumAPE = 0;
  let sumSAPE = 0;
  let mapeCount = 0;

  for (let i = 0; i < n; i++) {
    const a = actual[i];
    const p = predicted[i];
    const absErr = Math.abs(a - p);

    sumAE += absErr;
    sumSE += (a - p) ** 2;

    if (Math.abs(a) > 1e-10) {
      sumAPE += absErr / Math.abs(a);
      mapeCount++;
    }

    const denom = Math.abs(a) + Math.abs(p);
    if (denom > 1e-10) {
      sumSAPE += (2 * absErr) / denom;
    }
  }

  const mae = sumAE / n;
  const rmse = Math.sqrt(sumSE / n);
  const mape = mapeCount > 0 ? (sumAPE / mapeCount) * 100 : 0;
  const smape = (sumSAPE / n) * 100;

  return {
    mae: round(mae, 4),
    rmse: round(rmse, 4),
    mape: round(mape, 4),
    smape: round(smape, 4),
  };
}

function round(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

// ─── Demo Datasets ────────────────────────────────────────────────────────────

export interface DemoDataset {
  name: string;
  description: string;
  dates: string[];
  values: number[];
  freq: string;
}

/** Classic Air Passengers dataset — 144 monthly observations (Jan 1949 – Dec 1960) */
const AIR_PASSENGERS_VALUES = [
  112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118,
  115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140,
  145, 150, 178, 163, 172, 178, 199, 199, 184, 162, 146, 166,
  171, 180, 193, 181, 183, 218, 230, 242, 209, 191, 172, 194,
  196, 196, 236, 235, 229, 243, 264, 272, 237, 211, 180, 201,
  204, 188, 235, 227, 234, 264, 302, 293, 259, 229, 203, 229,
  242, 233, 267, 269, 270, 315, 364, 347, 312, 274, 237, 278,
  284, 277, 317, 313, 318, 374, 413, 405, 355, 306, 271, 306,
  315, 301, 356, 348, 355, 422, 465, 467, 404, 347, 305, 336,
  340, 318, 362, 348, 363, 435, 491, 505, 404, 359, 310, 337,
  360, 342, 406, 396, 420, 472, 548, 559, 463, 407, 362, 405,
  417, 391, 419, 461, 472, 535, 622, 606, 508, 461, 390, 432,
];

function generateMonthlyDates(startYear: number, startMonth: number, count: number): string[] {
  const dates: string[] = [];
  let year = startYear;
  let month = startMonth;
  for (let i = 0; i < count; i++) {
    dates.push(`${year}-${String(month).padStart(2, "0")}-01`);
    month++;
    if (month > 12) { month = 1; year++; }
  }
  return dates;
}

function generateWeeklyDates(startDate: string, count: number): string[] {
  const dates: string[] = [];
  const d = new Date(startDate);
  for (let i = 0; i < count; i++) {
    dates.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 7);
  }
  return dates;
}

/** Energy Production — 397 monthly observations (Jan 1985 – Jan 2018), simulated */
function generateEnergyProduction(): { dates: string[]; values: number[] } {
  const dates = generateMonthlyDates(1985, 1, 397);
  const values: number[] = [];
  // Trend + seasonality + noise
  for (let i = 0; i < 397; i++) {
    const trend = 60 + i * 0.08;
    const seasonal = 15 * Math.sin((2 * Math.PI * (i % 12)) / 12 - Math.PI / 2);
    const noise = (Math.random() - 0.5) * 5;
    values.push(Math.max(0, round(trend + seasonal + noise, 2)));
  }
  return { dates, values };
}

/** Retail Sales — 104 weekly observations (approx 2 years), simulated */
function generateRetailSales(): { dates: string[]; values: number[] } {
  const dates = generateWeeklyDates("2022-01-02", 104);
  const values: number[] = [];
  for (let i = 0; i < 104; i++) {
    const trend = 1000 + i * 2.5;
    const seasonal = 200 * Math.sin((2 * Math.PI * (i % 52)) / 52 - Math.PI / 2);
    // Holiday spike at week 51 (Christmas)
    const holiday = i % 52 === 51 ? 500 : 0;
    const noise = (Math.random() - 0.5) * 80;
    values.push(Math.max(0, round(trend + seasonal + holiday + noise, 2)));
  }
  return { dates, values };
}

const energyData = generateEnergyProduction();
const retailData = generateRetailSales();

export const DEMO_DATASETS: DemoDataset[] = [
  {
    name: "Air Passengers",
    description: "Classic monthly airline passenger counts (1949–1960). 144 data points with clear trend and seasonality.",
    dates: generateMonthlyDates(1949, 1, 144),
    values: AIR_PASSENGERS_VALUES,
    freq: "M",
  },
  {
    name: "Energy Production",
    description: "Monthly energy production index (1985–2018). ~397 data points with long-term trend and seasonal patterns.",
    dates: energyData.dates,
    values: energyData.values,
    freq: "M",
  },
  {
    name: "Retail Sales",
    description: "Weekly retail sales over 2 years (104 weeks). Includes holiday spikes and seasonal trends.",
    dates: retailData.dates,
    values: retailData.values,
    freq: "W",
  },
];
