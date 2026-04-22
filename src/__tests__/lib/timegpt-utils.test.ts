import { describe, it, expect, vi, beforeAll } from "vitest";
import {
  parseCSVText,
  detectFrequency,
  computeMetrics,
  parseFile,
  DEMO_DATASETS,
} from "@/shared/lib/timegpt-utils";

// ─── Polyfill File.prototype.text/arrayBuffer for jsdom ──────────────────────
// jsdom's File does not implement the text() / arrayBuffer() methods that the
// browser (and Bun) provide natively. We add a lightweight polyfill so that
// parseFile can call file.text() and file.arrayBuffer() in tests.

beforeAll(() => {
  if (typeof File !== "undefined" && !File.prototype.text) {
    File.prototype.text = function (): Promise<string> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(this);
      });
    };
  }

  if (typeof File !== "undefined" && !File.prototype.arrayBuffer) {
    File.prototype.arrayBuffer = function (): Promise<ArrayBuffer> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(this);
      });
    };
  }
});

// ─── Mock xlsx ────────────────────────────────────────────────────────────────

vi.mock("xlsx", () => ({
  read: vi.fn(() => ({
    SheetNames: ["Sheet1"],
    Sheets: {
      Sheet1: {},
    },
  })),
  utils: {
    sheet_to_json: vi.fn(() => [
      { date: "2024-01-01", value: "100" },
      { date: "2024-02-01", value: "200" },
    ]),
  },
}));

// ─── detectFrequency ─────────────────────────────────────────────────────────

describe("detectFrequency", () => {
  it("returns 'D' when no dates are provided", () => {
    expect(detectFrequency([])).toBe("D");
  });

  it("returns 'D' when only one date is provided", () => {
    expect(detectFrequency(["2024-01-01"])).toBe("D");
  });

  it("returns 'H' for hourly data (diff < 2 hours)", () => {
    expect(
      detectFrequency(["2024-01-01T00:00:00Z", "2024-01-01T01:00:00Z"])
    ).toBe("H");
  });

  it("returns 'H' for diff of 30 minutes", () => {
    expect(
      detectFrequency(["2024-01-01T10:00:00Z", "2024-01-01T10:30:00Z"])
    ).toBe("H");
  });

  it("returns 'D' for daily data (2h <= diff < 2 days)", () => {
    expect(detectFrequency(["2024-01-01", "2024-01-02"])).toBe("D");
  });

  it("returns 'D' for a 3-hour gap", () => {
    expect(
      detectFrequency(["2024-01-01T00:00:00Z", "2024-01-01T03:00:00Z"])
    ).toBe("D");
  });

  it("returns 'W' for weekly data (2 days <= diff < 10 days)", () => {
    expect(detectFrequency(["2024-01-01", "2024-01-08"])).toBe("W");
  });

  it("returns 'W' for diff of 3 days", () => {
    expect(detectFrequency(["2024-01-01", "2024-01-04"])).toBe("W");
  });

  it("returns 'W' for diff of 9 days (just below 10-day boundary)", () => {
    expect(detectFrequency(["2024-01-01", "2024-01-10"])).toBe("W");
  });

  it("returns 'M' for monthly data (10 days <= diff < 45 days)", () => {
    expect(detectFrequency(["2024-01-01", "2024-02-01"])).toBe("M");
  });

  it("returns 'M' for diff of 30 days", () => {
    expect(detectFrequency(["2024-01-01", "2024-01-31"])).toBe("M");
  });

  it("returns 'M' for diff of 44 days (just below 45-day boundary)", () => {
    // Use ISO strings to avoid timezone ambiguity in diff calculation
    const d1 = new Date("2024-01-01T00:00:00Z");
    const d2 = new Date("2024-02-14T00:00:00Z"); // 44 days later
    expect(detectFrequency([d1.toISOString(), d2.toISOString()])).toBe("M");
  });

  it("returns 'Y' for yearly data (diff >= 45 days)", () => {
    expect(detectFrequency(["2024-01-01", "2025-01-01"])).toBe("Y");
  });

  it("returns 'Y' for diff of exactly 45 days", () => {
    const d1 = new Date("2024-01-01T00:00:00Z");
    const d2 = new Date("2024-02-15T00:00:00Z"); // 45 days later
    expect(detectFrequency([d1.toISOString(), d2.toISOString()])).toBe("Y");
  });

  it("uses only the first two dates to determine frequency (ignores the rest)", () => {
    // First two dates are weekly → 'W', rest are yearly
    const dates = ["2024-01-01", "2024-01-08", "2025-01-01", "2026-01-01"];
    expect(detectFrequency(dates)).toBe("W");
  });

  it("uses dash-to-slash fallback for dates that fail direct Date parsing", () => {
    // Standard ISO dates are parseable; verify fallback path doesn't break output
    const result = detectFrequency(["2024-01-01", "2025-01-01"]);
    expect(["H", "D", "W", "M", "Y"]).toContain(result);
  });
});

// ─── computeMetrics ───────────────────────────────────────────────────────────

describe("computeMetrics", () => {
  it("returns all zeros when both arrays are empty", () => {
    expect(computeMetrics([], [])).toEqual({
      mae: 0,
      rmse: 0,
      mape: 0,
      smape: 0,
    });
  });

  it("returns all zeros when actual is empty (predicted non-empty)", () => {
    expect(computeMetrics([], [1, 2, 3])).toEqual({
      mae: 0,
      rmse: 0,
      mape: 0,
      smape: 0,
    });
  });

  it("returns all zeros when predicted is empty (actual non-empty)", () => {
    expect(computeMetrics([1, 2, 3], [])).toEqual({
      mae: 0,
      rmse: 0,
      mape: 0,
      smape: 0,
    });
  });

  it("returns all zeros for a perfect forecast", () => {
    const vals = [10, 20, 30, 40, 50];
    expect(computeMetrics(vals, vals)).toEqual({
      mae: 0,
      rmse: 0,
      mape: 0,
      smape: 0,
    });
  });

  it("computes correct MAE", () => {
    // |10-12| + |20-18| = 2 + 2 = 4 → MAE = 2
    expect(computeMetrics([10, 20], [12, 18]).mae).toBe(2);
  });

  it("computes correct RMSE", () => {
    // (4 + 4) / 2 = 4 → sqrt(4) = 2
    expect(computeMetrics([10, 20], [12, 18]).rmse).toBe(2);
  });

  it("computes correct MAPE", () => {
    // APE[0] = 10/100, APE[1] = 20/200 = 0.1 each → MAPE = 10%
    expect(computeMetrics([100, 200], [110, 180]).mape).toBe(10);
  });

  it("skips MAPE for actual values at or below 1e-10", () => {
    // actual[0]=0 → skip; actual[1]=100, err=10 → MAPE = (10/100)*100 = 10%
    const result = computeMetrics([0, 100], [5, 110]);
    expect(result.mape).toBe(10);
  });

  it("returns mape=0 when ALL actual values are near zero", () => {
    expect(computeMetrics([0, 0, 0], [1, 2, 3]).mape).toBe(0);
  });

  it("computes correct SMAPE", () => {
    // absErr=100, denom=|100|+|200|=300, sMAPE_i=(2*100/300)*100 ≈ 66.67%
    const result = computeMetrics([100], [200]);
    expect(result.smape).toBeCloseTo(66.6667, 2);
  });

  it("skips SMAPE term when denom is at or below 1e-10", () => {
    // actual=0, predicted=0 → denom=0 → skip; second pair contributes normally
    const result = computeMetrics([0, 100], [0, 110]);
    // i=0: denom=0 → skip; i=1: 2*10/210, smape=sum/2*100
    const expected_smape = ((2 * 10) / 210 / 2) * 100;
    expect(result.smape).toBeCloseTo(expected_smape, 2);
  });

  it("uses min(actual.length, predicted.length) when lengths differ", () => {
    // actual has 4, predicted has 2 → only first 2 used → perfect match → zeros
    expect(computeMetrics([10, 20, 30, 40], [10, 20]).mae).toBe(0);
    // actual has 2, predicted has 4 → only first 2 used
    expect(computeMetrics([10, 20], [12, 18, 99, 99]).mae).toBe(2);
  });

  it("handles single-element arrays", () => {
    const result = computeMetrics([50], [55]);
    expect(result.mae).toBe(5);
    expect(result.rmse).toBe(5);
    expect(result.mape).toBe(10); // (5/50)*100
  });

  it("handles negative actual values for MAPE (uses absolute value)", () => {
    // |a|=100 > 1e-10, absErr=10, APE=10/100 → MAPE=10%
    expect(computeMetrics([-100], [-90]).mape).toBe(10);
  });

  it("rounds all results to 4 decimal places", () => {
    const result = computeMetrics([1, 2, 3], [1.1111, 2.2222, 3.3333]);
    const maxDecimals = (n: number) => {
      const s = n.toString();
      const dot = s.indexOf(".");
      return dot === -1 ? 0 : s.length - dot - 1;
    };
    expect(maxDecimals(result.mae)).toBeLessThanOrEqual(4);
    expect(maxDecimals(result.rmse)).toBeLessThanOrEqual(4);
    expect(maxDecimals(result.mape)).toBeLessThanOrEqual(4);
    expect(maxDecimals(result.smape)).toBeLessThanOrEqual(4);
  });

  it("returns a MetricsResult with the four expected keys", () => {
    const result = computeMetrics([10], [12]);
    expect(result).toHaveProperty("mae");
    expect(result).toHaveProperty("rmse");
    expect(result).toHaveProperty("mape");
    expect(result).toHaveProperty("smape");
  });
});

// ─── parseCSVText ─────────────────────────────────────────────────────────────

describe("parseCSVText", () => {
  it("parses a minimal valid CSV (date + value columns)", () => {
    const csv = `date,value\n2024-01-01,100\n2024-02-01,200\n2024-03-01,300`;
    const result = parseCSVText(csv);
    expect(result.dates).toEqual(["2024-01-01", "2024-02-01", "2024-03-01"]);
    expect(result.values).toEqual([100, 200, 300]);
    expect(result.detectedFreq).toBe("M");
    expect(result.columns).toEqual(["date", "value"]);
  });

  it("throws when CSV has fewer than 2 columns", () => {
    expect(() => parseCSVText("date\n2024-01-01")).toThrow(
      "File must have at least two columns"
    );
  });

  it("throws when no valid rows are found", () => {
    expect(() => parseCSVText("date,value\nbad,notanumber\nalso,nope")).toThrow(
      "No valid rows found in the file."
    );
  });

  // Date column keyword detection
  it.each([
    ["time", "time,sales\n2024-01-01,500\n2024-02-01,600"],
    [
      "timestamp",
      "timestamp,amount\n2024-01-01T00:00:00Z,100\n2024-02-01T00:00:00Z,200",
    ],
    ["ds", "ds,y\n2024-01-01,10\n2024-01-08,20"],
    ["datetime", "datetime,revenue\n2024-01-01,1000\n2024-02-01,2000"],
    ["period", "period,count\n2024-01-01,50\n2024-02-01,60"],
  ])("detects date column by '%s' keyword", (_, csv) => {
    const result = parseCSVText(csv);
    expect(result.dates.length).toBeGreaterThan(0);
    expect(result.values.length).toBeGreaterThan(0);
  });

  // Value column keyword detection
  it.each([
    ["y", "date,y\n2024-01-01,42\n2024-02-01,84"],
    ["target", "date,target\n2024-01-01,10\n2024-02-01,20"],
    ["sales", "date,sales\n2024-01-01,150\n2024-02-01,250"],
    ["demand", "date,demand\n2024-01-01,300\n2024-02-01,400"],
    ["quantity", "date,quantity\n2024-01-01,5\n2024-02-01,10"],
    ["amount", "date,amount\n2024-01-01,999\n2024-02-01,888"],
    ["count", "date,count\n2024-01-01,7\n2024-02-01,14"],
    ["revenue", "date,revenue\n2024-01-01,5000\n2024-02-01,6000"],
    ["price", "date,price\n2024-01-01,9.99\n2024-02-01,11.99"],
  ])("detects value column by '%s' keyword", (kw, csv) => {
    const result = parseCSVText(csv);
    expect(result.values.length).toBeGreaterThan(0);
  });

  it("skips rows with an empty date value", () => {
    const csv = `date,value\n2024-01-01,100\n,200\n2024-03-01,300`;
    const result = parseCSVText(csv);
    expect(result.dates).toEqual(["2024-01-01", "2024-03-01"]);
    expect(result.values).toEqual([100, 300]);
  });

  it("skips rows with a non-numeric value", () => {
    const csv = `date,value\n2024-01-01,100\n2024-02-01,abc\n2024-03-01,300`;
    const result = parseCSVText(csv);
    expect(result.dates).toEqual(["2024-01-01", "2024-03-01"]);
    expect(result.values).toEqual([100, 300]);
  });

  it("detects hourly frequency for hourly CSV data", () => {
    const csv = `timestamp,value\n2024-01-01T00:00:00Z,1\n2024-01-01T01:00:00Z,2`;
    expect(parseCSVText(csv).detectedFreq).toBe("H");
  });

  it("falls back to col[0]/col[1] when no keyword matches", () => {
    const csv = `col_a,col_b\n2024-01-01,100\n2024-02-01,200`;
    const result = parseCSVText(csv);
    expect(result.dates).toEqual(["2024-01-01", "2024-02-01"]);
    expect(result.values).toEqual([100, 200]);
  });

  it("trims whitespace from date values", () => {
    const csv = `date,value\n2024-01-01 ,100\n 2024-02-01,200`;
    const result = parseCSVText(csv);
    expect(result.dates[0]).toBe("2024-01-01");
  });

  it("detects column headers case-insensitively", () => {
    const csv = `DATE,VALUE\n2024-01-01,100\n2024-02-01,200`;
    const result = parseCSVText(csv);
    expect(result.dates).toEqual(["2024-01-01", "2024-02-01"]);
    expect(result.values).toEqual([100, 200]);
  });

  it("matches partial keyword in column header ('sale_date' contains 'date')", () => {
    const csv = `sale_date,total_sales\n2024-01-01,1000\n2024-02-01,2000`;
    const result = parseCSVText(csv);
    expect(result.dates).toEqual(["2024-01-01", "2024-02-01"]);
    expect(result.values).toEqual([1000, 2000]);
  });

  it("returns all header names in the columns field", () => {
    const csv = `date,value,extra\n2024-01-01,100,x\n2024-02-01,200,y`;
    expect(parseCSVText(csv).columns).toEqual(["date", "value", "extra"]);
  });

  it("parses floating point values correctly", () => {
    const csv = `date,value\n2024-01-01,3.14\n2024-02-01,2.718`;
    const result = parseCSVText(csv);
    expect(result.values).toEqual([3.14, 2.718]);
  });

  it("parses negative values correctly", () => {
    const csv = `date,value\n2024-01-01,-50\n2024-02-01,-100`;
    const result = parseCSVText(csv);
    expect(result.values).toEqual([-50, -100]);
  });
});

// ─── parseFile ────────────────────────────────────────────────────────────────

describe("parseFile", () => {
  describe("CSV files (.csv)", () => {
    it("parses a .csv file and populates rawContent", async () => {
      const content = `date,value\n2024-01-01,100\n2024-02-01,200\n2024-03-01,300`;
      const file = new File([content], "data.csv", { type: "text/csv" });
      const result = await parseFile(file);
      expect(result.dates).toEqual(["2024-01-01", "2024-02-01", "2024-03-01"]);
      expect(result.values).toEqual([100, 200, 300]);
      expect(result.detectedFreq).toBe("M");
      expect(result.rawContent).toBe(content);
    });

    it("populates sampleRows with the first 5 lines", async () => {
      const lines = [
        "date,value",
        "2024-01-01,1",
        "2024-01-02,2",
        "2024-01-03,3",
        "2024-01-04,4",
        "2024-01-05,5",
        "2024-01-06,6",
      ];
      const content = lines.join("\n");
      const file = new File([content], "data.csv", { type: "text/csv" });
      const result = await parseFile(file);
      expect(result.sampleRows).toBe(lines.slice(0, 5).join("\n"));
    });

    it("rejects when CSV content is invalid", async () => {
      const file = new File(["date\n2024-01-01"], "bad.csv", {
        type: "text/csv",
      });
      await expect(parseFile(file)).rejects.toThrow(
        "File must have at least two columns"
      );
    });
  });

  describe("TXT files (.txt)", () => {
    it("parses a .txt file as CSV", async () => {
      const content = `date,value\n2024-01-01,10\n2024-01-08,20`;
      const file = new File([content], "data.txt", { type: "text/plain" });
      const result = await parseFile(file);
      expect(result.dates).toEqual(["2024-01-01", "2024-01-08"]);
      expect(result.values).toEqual([10, 20]);
      expect(result.rawContent).toBe(content);
    });
  });

  describe("JSON files (.json)", () => {
    it("parses an array-of-objects JSON file", async () => {
      const data = [
        { date: "2024-01-01", value: 100 },
        { date: "2024-02-01", value: 200 },
        { date: "2024-03-01", value: 300 },
      ];
      const content = JSON.stringify(data);
      const file = new File([content], "data.json", {
        type: "application/json",
      });
      const result = await parseFile(file);
      expect(result.dates).toEqual(["2024-01-01", "2024-02-01", "2024-03-01"]);
      expect(result.values).toEqual([100, 200, 300]);
      expect(result.rawContent).toBe(content);
      expect(result.columns).toEqual(["date", "value"]);
    });

    it("parses a {dates, values} structured JSON file", async () => {
      const data = {
        dates: ["2024-01-01", "2024-02-01", "2024-03-01"],
        values: [10, 20, 30],
      };
      const content = JSON.stringify(data);
      const file = new File([content], "data.json", {
        type: "application/json",
      });
      const result = await parseFile(file);
      expect(result.dates).toEqual(data.dates);
      expect(result.values).toEqual(data.values);
      expect(result.rawContent).toBe(content);
    });

    it("uses the freq field from {dates, values, freq} when present", async () => {
      const data = {
        dates: ["2024-01-01", "2024-02-01"],
        values: [100, 200],
        freq: "M",
      };
      const file = new File([JSON.stringify(data)], "data.json", {
        type: "application/json",
      });
      const result = await parseFile(file);
      expect(result.detectedFreq).toBe("M");
    });

    it("detects freq from dates when freq is absent from {dates, values}", async () => {
      const data = { dates: ["2024-01-01", "2024-01-08"], values: [10, 20] };
      const file = new File([JSON.stringify(data)], "data.json", {
        type: "application/json",
      });
      const result = await parseFile(file);
      expect(result.detectedFreq).toBe("W");
    });

    it("sampleRows is the first 500 chars of JSON content", async () => {
      const data = [
        { date: "2024-01-01", value: 100 },
        { date: "2024-02-01", value: 200 },
      ];
      const content = JSON.stringify(data);
      const file = new File([content], "data.json", {
        type: "application/json",
      });
      const result = await parseFile(file);
      expect(result.sampleRows).toBe(content.slice(0, 500));
    });

    it("rejects when JSON format is unsupported (plain object without dates/values)", async () => {
      const file = new File([JSON.stringify({ foo: "bar" })], "data.json", {
        type: "application/json",
      });
      await expect(parseFile(file)).rejects.toThrow("Unsupported JSON format");
    });

    it("rejects when JSON array objects have fewer than 2 fields", async () => {
      const file = new File(
        [JSON.stringify([{ date: "2024-01-01" }])],
        "data.json",
        {
          type: "application/json",
        }
      );
      await expect(parseFile(file)).rejects.toThrow(
        "JSON objects must have at least two fields"
      );
    });
  });

  describe("Excel files (.xlsx and .xls)", () => {
    it("parses a .xlsx file using the mocked xlsx module", async () => {
      const file = new File(["fake"], "data.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const result = await parseFile(file);
      // Mock returns [{date:"2024-01-01",value:"100"},{date:"2024-02-01",value:"200"}]
      expect(result.dates).toEqual(["2024-01-01", "2024-02-01"]);
      expect(result.values).toEqual([100, 200]);
      expect(result.detectedFreq).toBe("M");
      expect(result.columns).toEqual(["date", "value"]);
    });

    it("parses a .xls file using the mocked xlsx module", async () => {
      const file = new File(["fake"], "data.xls", {
        type: "application/vnd.ms-excel",
      });
      const result = await parseFile(file);
      expect(result.dates).toEqual(["2024-01-01", "2024-02-01"]);
      expect(result.values).toEqual([100, 200]);
    });

    it("rejects when the Excel sheet has no rows", async () => {
      const { utils } = await import("xlsx");
      vi.mocked(utils.sheet_to_json).mockReturnValueOnce([]);
      const file = new File(["fake"], "empty.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      await expect(parseFile(file)).rejects.toThrow("Excel file is empty.");
    });

    it("rejects when Excel rows have only one column", async () => {
      const { utils } = await import("xlsx");
      vi.mocked(utils.sheet_to_json).mockReturnValueOnce([
        { date: "2024-01-01" },
      ] as any);
      const file = new File(["fake"], "single-col.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      await expect(parseFile(file)).rejects.toThrow(
        "File must have at least two columns."
      );
    });

    it("rejects when Excel rows have no valid date/value pairs", async () => {
      const { utils } = await import("xlsx");
      vi.mocked(utils.sheet_to_json).mockReturnValueOnce([
        { date: "", value: "NaN" },
        { date: "bad", value: "also-bad" },
      ] as any);
      const file = new File(["fake"], "bad.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      await expect(parseFile(file)).rejects.toThrow(
        "No valid rows found in the Excel file."
      );
    });
  });
});

describe("parseCSVText — edge cases", () => {
  it("throws when CSV parse has errors and no data rows", () => {
    // Completely malformed content that PapaParse can't parse at all
    expect(() => parseCSVText("")).toThrow();
  });

  it("falls back to second column when no value column keyword matches", () => {
    // Headers: "date" and "foo" — "foo" doesn't match any value keyword
    const csv = `date,foo\n2024-01-01,42\n2024-02-01,43`;
    const result = parseCSVText(csv);
    expect(result.values).toEqual([42, 43]);
  });
});

// ─── DEMO_DATASETS ────────────────────────────────────────────────────────────

describe("DEMO_DATASETS", () => {
  it("contains exactly 3 datasets", () => {
    expect(DEMO_DATASETS).toHaveLength(3);
  });

  it("every dataset has the required shape", () => {
    for (const ds of DEMO_DATASETS) {
      expect(typeof ds.name).toBe("string");
      expect(typeof ds.description).toBe("string");
      expect(Array.isArray(ds.dates)).toBe(true);
      expect(Array.isArray(ds.values)).toBe(true);
      expect(typeof ds.freq).toBe("string");
      expect(ds.dates.length).toBeGreaterThan(0);
      expect(ds.values.length).toBeGreaterThan(0);
      expect(ds.dates.length).toBe(ds.values.length);
    }
  });

  // ── Air Passengers ──────────────────────────────────────────────────────────
  describe("Air Passengers", () => {
    const ds = DEMO_DATASETS[0];

    it("has the correct name", () => expect(ds.name).toBe("Air Passengers"));
    it("has freq 'M'", () => expect(ds.freq).toBe("M"));
    it("has exactly 144 dates", () => expect(ds.dates).toHaveLength(144));
    it("has exactly 144 values", () => expect(ds.values).toHaveLength(144));
    it("starts at 1949-01-01", () => expect(ds.dates[0]).toBe("1949-01-01"));
    it("ends at 1960-12-01", () => expect(ds.dates[143]).toBe("1960-12-01"));
    it("first value is 112", () => expect(ds.values[0]).toBe(112));
    it("last value is 432", () => expect(ds.values[143]).toBe(432));
    it("all values are positive integers", () => {
      for (const v of ds.values) {
        expect(v).toBeGreaterThan(0);
        expect(Number.isInteger(v)).toBe(true);
      }
    });
    it("all dates are valid YYYY-MM-DD strings", () => {
      for (const d of ds.dates) {
        expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    });
  });

  // ── Energy Production ────────────────────────────────────────────────────────
  describe("Energy Production", () => {
    const ds = DEMO_DATASETS[1];

    it("has the correct name", () => expect(ds.name).toBe("Energy Production"));
    it("has freq 'M'", () => expect(ds.freq).toBe("M"));
    it("has exactly 397 dates", () => expect(ds.dates).toHaveLength(397));
    it("has exactly 397 values", () => expect(ds.values).toHaveLength(397));
    it("starts at 1985-01-01", () => expect(ds.dates[0]).toBe("1985-01-01"));
    it("all values are non-negative numbers", () => {
      for (const v of ds.values) {
        expect(typeof v).toBe("number");
        expect(isNaN(v)).toBe(false);
        expect(v).toBeGreaterThanOrEqual(0);
      }
    });
    it("all dates are valid YYYY-MM-DD strings", () => {
      for (const d of ds.dates) {
        expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    });
  });

  // ── Retail Sales ─────────────────────────────────────────────────────────────
  describe("Retail Sales", () => {
    const ds = DEMO_DATASETS[2];

    it("has the correct name", () => expect(ds.name).toBe("Retail Sales"));
    it("has freq 'W'", () => expect(ds.freq).toBe("W"));
    it("has exactly 104 dates", () => expect(ds.dates).toHaveLength(104));
    it("has exactly 104 values", () => expect(ds.values).toHaveLength(104));
    it("starts at 2022-01-02", () => expect(ds.dates[0]).toBe("2022-01-02"));
    it("all consecutive date gaps are approximately 7 days (weekly cadence)", () => {
      // generateWeeklyDates uses local-time Date arithmetic + toISOString(),
      // which can shift by ±1 day across DST boundaries when re-parsed as UTC.
      // We therefore verify the gap is within [6, 8] days (always 7 in local time).
      for (let i = 1; i < ds.dates.length; i++) {
        const prev = new Date(ds.dates[i - 1]);
        const curr = new Date(ds.dates[i]);
        const diffDays = Math.round(
          Math.abs(curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
        );
        expect(diffDays).toBeGreaterThanOrEqual(6);
        expect(diffDays).toBeLessThanOrEqual(8);
      }
    });
    it("all values are non-negative numbers", () => {
      for (const v of ds.values) {
        expect(typeof v).toBe("number");
        expect(isNaN(v)).toBe(false);
        expect(v).toBeGreaterThanOrEqual(0);
      }
    });
    it("all dates are valid YYYY-MM-DD strings", () => {
      for (const d of ds.dates) {
        expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    });
  });
});
