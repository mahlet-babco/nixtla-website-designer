import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/shared/lib/supabase/server";
import {
  validatePlaygroundForecastInput,
  MAX_UPLOAD_FILE_SIZE,
} from "@/shared/lib/validation";
import { generateFutureDates } from "@/shared/lib/generate-future-dates";

const TIMEGPT_API_URL =
  process.env.TIMEGPT_API_URL || "https://api.nixtla.io";

// ── CSV parsing into series ───────────────────────────────────────────────

interface ParsedSeries {
  id: string;
  dates: string[];
  values: number[];
  exogValues: number[][]; // exogValues[colIdx][rowIdx]
}

interface ParsedCSV {
  series: ParsedSeries[];
  exogColumns: string[];
}

function parseCSV(
  text: string,
  timeCol: string,
  targetCol: string,
  idCol: string
): ParsedCSV {
  const lines = text
    .trim()
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    throw new Error("CSV must have a header row and at least one data row");
  }

  const headers = lines[0].split(",").map((h) => h.trim());
  const headersLower = headers.map((h) => h.toLowerCase());

  // Find column indices with fallbacks
  let timeIdx = headersLower.indexOf(timeCol.toLowerCase());
  if (timeIdx === -1) {
    timeIdx = headersLower.findIndex(
      (h) => h === "ds" || h === "date" || h === "timestamp"
    );
  }
  if (timeIdx === -1) timeIdx = 0;

  let targetIdx = headersLower.indexOf(targetCol.toLowerCase());
  if (targetIdx === -1) {
    targetIdx = headersLower.findIndex(
      (h) => h === "y" || h === "value" || h === "count"
    );
  }
  if (targetIdx === -1) targetIdx = 1;

  const idIdx = headersLower.indexOf(idCol.toLowerCase());

  // Identify numeric exogenous columns (exclude time, target, id)
  const exogIndices: number[] = [];
  const exogColumns: string[] = [];
  if (lines.length > 1) {
    const sampleValues = lines[1].split(",").map((v) => v.trim());
    for (let i = 0; i < headers.length; i++) {
      if (i === timeIdx || i === targetIdx || i === idIdx) continue;
      const num = parseFloat(sampleValues[i] ?? "");
      if (!isNaN(num)) {
        exogIndices.push(i);
        exogColumns.push(headers[i]);
      }
    }
  }

  // Group rows by series ID
  const seriesMap = new Map<
    string,
    { dates: string[]; values: number[]; exog: number[][] }
  >();

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((v) => v.trim());
    const date = cols[timeIdx] ?? "";
    const value = parseFloat(cols[targetIdx] ?? "");
    if (!date || isNaN(value)) continue;

    const id = idIdx >= 0 ? cols[idIdx] || "default" : "default";

    if (!seriesMap.has(id)) {
      seriesMap.set(id, {
        dates: [],
        values: [],
        exog: exogIndices.map(() => []),
      });
    }
    const series = seriesMap.get(id)!;
    series.dates.push(date);
    series.values.push(value);

    for (let j = 0; j < exogIndices.length; j++) {
      const exogVal = parseFloat(cols[exogIndices[j]] ?? "");
      series.exog[j].push(isNaN(exogVal) ? 0 : exogVal);
    }
  }

  const result: ParsedSeries[] = [];
  for (const [id, data] of seriesMap) {
    result.push({
      id,
      dates: data.dates,
      values: data.values,
      exogValues: data.exog,
    });
  }

  return { series: result, exogColumns };
}

// ── Parse future exogenous CSV ────────────────────────────────────────────

function parseFutureExog(
  text: string,
  timeCol: string,
  idCol: string,
  exogColumns: string[]
): number[][] {
  const lines = text
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2 || exogColumns.length === 0) return [];

  const headers = lines[0].split(",").map((h) => h.trim());
  const headersLower = headers.map((h) => h.toLowerCase());

  // Find exog column indices in the future file
  const exogIndices: number[] = [];
  for (const col of exogColumns) {
    const idx = headersLower.indexOf(col.toLowerCase());
    if (idx === -1) return []; // Missing column — skip future exog
    exogIndices.push(idx);
  }

  const result: number[][] = exogColumns.map(() => []);

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((v) => v.trim());
    for (let j = 0; j < exogIndices.length; j++) {
      const val = parseFloat(cols[exogIndices[j]] ?? "");
      result[j].push(isNaN(val) ? 0 : val);
    }
  }

  return result;
}

// ── POST handler ──────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  // Require authenticated user to prevent anonymous proxy abuse
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();

    const apiKey = formData.get("apiKey") as string;
    const model = formData.get("model") as string;
    const horizon = parseInt(formData.get("horizon") as string, 10);
    const frequency = (formData.get("frequency") as string) || "H";
    const confidenceLevel = parseInt(
      (formData.get("confidenceLevel") as string) || "90",
      10
    );
    const idColumn = (formData.get("idColumn") as string) || "unique_id";
    const timeColumn = (formData.get("timeColumn") as string) || "ds";
    const targetColumn = (formData.get("targetColumn") as string) || "y";
    const finetuneSteps = parseInt(
      (formData.get("finetuneSteps") as string) || "0",
      10
    );
    const finetuneDepth = parseInt(
      (formData.get("finetuneDepth") as string) || "1",
      10
    );
    const lossFunction =
      (formData.get("lossFunction") as string) || "default";
    const historicalFile = formData.get("historicalFile") as File;
    const futureFile = formData.get("futureFile") as File | null;

    const validationError = validatePlaygroundForecastInput({
      apiKey,
      model,
      horizon,
      frequency,
      confidenceLevel,
      finetuneSteps,
      finetuneDepth,
      lossFunction,
      idColumn,
      timeColumn,
      targetColumn,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    if (!historicalFile) {
      return NextResponse.json(
        { error: "Historical data file is required" },
        { status: 400 }
      );
    }

    if (historicalFile.size > MAX_UPLOAD_FILE_SIZE) {
      return NextResponse.json(
        { error: `Historical file must be at most ${MAX_UPLOAD_FILE_SIZE / 1024 / 1024} MB` },
        { status: 413 }
      );
    }

    if (futureFile && futureFile.size > MAX_UPLOAD_FILE_SIZE) {
      return NextResponse.json(
        { error: `Future file must be at most ${MAX_UPLOAD_FILE_SIZE / 1024 / 1024} MB` },
        { status: 413 }
      );
    }

    // Parse historical CSV into v2 series format
    const csvText = await historicalFile.text();
    const parsed = parseCSV(csvText, timeColumn, targetColumn, idColumn);

    if (parsed.series.length === 0) {
      return NextResponse.json(
        { error: "No valid data rows found in CSV" },
        { status: 400 }
      );
    }

    // Build v2 series payload: concatenate all series values
    const allValues: number[] = [];
    const sizes: number[] = [];
    for (const s of parsed.series) {
      allValues.push(...s.values);
      sizes.push(s.values.length);
    }
    const seriesPayload: Record<string, unknown> = {
      y: allValues,
      sizes,
    };

    // Add historical exogenous variables if present
    if (parsed.exogColumns.length > 0) {
      // X is a 2D array: X[colIdx] = values concatenated across all series
      const X: number[][] = parsed.exogColumns.map(() => []);
      for (const s of parsed.series) {
        for (let c = 0; c < s.exogValues.length; c++) {
          X[c].push(...s.exogValues[c]);
        }
      }
      seriesPayload.X = X;

      // Add future exogenous if provided
      if (futureFile && futureFile.size > 0) {
        const futureText = await futureFile.text();
        const futureExog = parseFutureExog(
          futureText,
          timeColumn,
          idColumn,
          parsed.exogColumns
        );
        if (futureExog.length > 0) {
          seriesPayload.X_future = futureExog;
        }
      }
    }

    const h = horizon || 12;
    const body: Record<string, unknown> = {
      series: seriesPayload,
      h,
      freq: frequency,
      model: model || "timegpt-1",
      level: [confidenceLevel],
    };

    if (finetuneSteps > 0) {
      body.finetune_steps = finetuneSteps;
      body.finetune_depth = finetuneDepth;
    }

    if (lossFunction && lossFunction !== "default") {
      body.loss = lossFunction;
    }

    // Call TimeGPT v2 API
    const bodyJson = JSON.stringify(body);

    const response = await fetch(`${TIMEGPT_API_URL}/v2/forecast`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: bodyJson,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        {
          error:
            (errorData as Record<string, string>).detail ||
            (errorData as Record<string, string>).message ||
            `TimeGPT API error: ${response.status}`,
        },
        { status: response.status }
      );
    }

    const result = await response.json();

    // ── Parse v2 response ─────────────────────────────────────────────────
    // v2 returns: { mean: number[], sizes?: number[], intervals?: {...} }
    const apiResult = result as {
      mean?: number[];
      sizes?: number[];
      intervals?: Record<string, number[]>;
    };

    const forecastMean: number[] = apiResult.mean ?? [];
    const forecastSizes: number[] = apiResult.sizes ?? [forecastMean.length];
    // Use the first series for chart display
    const firstSeries = parsed.series[0];
    const firstForecastSize = Math.min(
      forecastSizes[0] ?? forecastMean.length,
      forecastMean.length
    );
    const firstForecastValues = forecastMean.slice(0, firstForecastSize);

    // Cap historical to last 500 points
    const MAX_HISTORICAL = 500;
    const histDates = firstSeries.dates.slice(-MAX_HISTORICAL);
    const histValues = firstSeries.values.slice(-MAX_HISTORICAL);

    const historical = histDates.map((date, i) => ({
      date,
      value: histValues[i],
    }));

    // Generate future dates from last historical date
    const lastDate = firstSeries.dates[firstSeries.dates.length - 1];
    const futureDates = generateFutureDates(lastDate, frequency, firstForecastSize);

    const forecast = futureDates.map((date, i) => ({
      date,
      value: firstForecastValues[i] ?? 0,
    }));

    const responsePayload = { historical, forecast };
    const responseJson = JSON.stringify(responsePayload);

    return new NextResponse(responseJson, {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
