import { tool } from "ai";
import { z } from "zod";
import { generateFutureDates } from "@/shared/lib/generate-future-dates";
import { sandboxRunCode, sandboxTransformData } from "@/shared/lib/vercel-sandbox";

const NIXTLA_API_URL = "https://api.nixtla.io";

interface FileData {
  dates: string[];
  values: number[];
  freq: string;
  filename?: string;
}

interface TransformedDataRef {
  current: { dates: string[]; values: number[]; freq: string; filename?: string } | null;
}

interface BuildToolsOptions {
  apiKey: string;
  fileData: FileData | undefined;
  rawFileContent: string | undefined;
  webSearchEnabled: boolean;
  transformedDataRef: TransformedDataRef;
}

export function buildTools({
  apiKey,
  fileData,
  rawFileContent,
  webSearchEnabled,
  transformedDataRef,
}: BuildToolsOptions) {
  return {
    generate_forecast: tool({
      description: "Generate a time series forecast using TimeGPT API",
      inputSchema: z.object({
        model: z
          .enum(["timegpt-1", "timegpt-1-long-horizon"])
          .describe(
            "Model to use. Use timegpt-1-long-horizon when horizon exceeds one seasonal cycle"
          ),
        horizon: z.number().describe("Number of steps to forecast"),
        freq: z
          .string()
          .describe("Data frequency: D=daily, W=weekly, M=monthly, H=hourly, Y=yearly"),
        confidence_level: z
          .number()
          .optional()
          .describe("Confidence level for intervals (80 or 95)"),
        reason: z
          .string()
          .describe("Brief explanation of why this model and parameters were chosen"),
      }),
      execute: async ({ model, horizon, freq, confidence_level, reason }) => {
        const effectiveData = transformedDataRef.current ?? fileData;
        if (!effectiveData) {
          return {
            error: "No file data available. Please upload a time series file first.",
          };
        }

        try {
          const seriesPayload = {
            y: effectiveData.values,
            sizes: [effectiveData.values.length],
          };

          const nixtlaBody: Record<string, unknown> = {
            series: seriesPayload,
            freq,
            h: horizon,
            model,
          };

          if (confidence_level) {
            nixtlaBody.level = [confidence_level];
          }

          const nixtlaResponse = await fetch(`${NIXTLA_API_URL}/v2/forecast`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(nixtlaBody),
          });

          if (!nixtlaResponse.ok) {
            const errData = await nixtlaResponse.json().catch(() => ({}));
            const errMsg =
              (errData as Record<string, string>).detail ||
              (errData as Record<string, string>).message ||
              `Nixtla API error: ${nixtlaResponse.status}`;
            return { error: errMsg };
          }

          const nixtlaResult = await nixtlaResponse.json();

          // Generate future dates from last historical date
          const lastDate = effectiveData.dates[effectiveData.dates.length - 1];
          const futureDates = generateFutureDates(lastDate, freq, horizon);

          // Extract forecast values
          const forecastMean: number[] = nixtlaResult.mean ?? [];

          // Extract confidence intervals
          let lo80: number[] | undefined;
          let hi80: number[] | undefined;
          let lo95: number[] | undefined;
          let hi95: number[] | undefined;

          if (nixtlaResult.intervals) {
            for (const [key, arr] of Object.entries(nixtlaResult.intervals)) {
              const lowerKey = key.toLowerCase();
              if (lowerKey.includes("lo-80") || lowerKey.includes("lo_80")) {
                lo80 = arr as number[];
              } else if (lowerKey.includes("hi-80") || lowerKey.includes("hi_80")) {
                hi80 = arr as number[];
              } else if (lowerKey.includes("lo-95") || lowerKey.includes("lo_95")) {
                lo95 = arr as number[];
              } else if (lowerKey.includes("hi-95") || lowerKey.includes("hi_95")) {
                hi95 = arr as number[];
              }
            }
          }

          return {
            dates: [...effectiveData.dates, ...futureDates],
            actual: effectiveData.values,
            forecast: forecastMean,
            ...(lo80 ? { lo80 } : {}),
            ...(hi80 ? { hi80 } : {}),
            ...(lo95 ? { lo95 } : {}),
            ...(hi95 ? { hi95 } : {}),
            model,
            horizon,
            freq,
            reason,
          };
        } catch (err) {
          const message = err instanceof Error ? err.message : "Forecast failed";
          return { error: message };
        }
      },
    }),

    analyze_data: tool({
      description: "Analyze time series data to provide statistics and insights",
      inputSchema: z.object({
        analysis_type: z.enum(["summary", "trend", "seasonality", "anomalies"]),
      }),
      execute: async ({ analysis_type }) => {
        const effectiveData = transformedDataRef.current ?? fileData;
        if (!effectiveData) {
          return { error: "No data available. Please upload a time series file first." };
        }

        const values = effectiveData.values;
        const n = values.length;

        if (n === 0) {
          return { error: "No data points found." };
        }

        const sorted = [...values].sort((a, b) => a - b);
        const min = sorted[0];
        const max = sorted[sorted.length - 1];
        const mean = values.reduce((s, v) => s + v, 0) / n;
        const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
        const std = Math.sqrt(variance);
        const median =
          n % 2 === 0
            ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2
            : sorted[Math.floor(n / 2)];

        // Trend: compare first and second halves
        const firstHalf = values.slice(0, Math.floor(n / 2));
        const secondHalf = values.slice(Math.floor(n / 2));
        const firstMean = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
        const secondMean = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;
        const trendDirection =
          secondMean > firstMean * 1.05
            ? "upward"
            : secondMean < firstMean * 0.95
            ? "downward"
            : "stable";
        const trendChangePercent = (((secondMean - firstMean) / firstMean) * 100).toFixed(1);

        // Anomalies: values beyond 2.5 std from mean
        const anomalyThreshold = 2.5 * std;
        const anomalies = values
          .map((v, i) => ({ index: i, date: effectiveData.dates[i], value: v }))
          .filter((p) => Math.abs(p.value - mean) > anomalyThreshold);

        // Seasonality check via coefficient of variation
        const cv = std / Math.abs(mean);
        const hasSeasonality = cv > 0.1 && n >= 24;

        switch (analysis_type) {
          case "summary":
            return {
              analysis_type,
              series_length: n,
              frequency: effectiveData.freq,
              filename: effectiveData.filename,
              date_range: {
                start: effectiveData.dates[0],
                end: effectiveData.dates[n - 1],
              },
              statistics: {
                min: Math.round(min * 100) / 100,
                max: Math.round(max * 100) / 100,
                mean: Math.round(mean * 100) / 100,
                median: Math.round(median * 100) / 100,
                std: Math.round(std * 100) / 100,
                cv: Math.round(cv * 1000) / 10 + "%",
              },
            };

          case "trend":
            return {
              analysis_type,
              trend_direction: trendDirection,
              trend_change_percent: trendChangePercent + "%",
              first_half_mean: Math.round(firstMean * 100) / 100,
              second_half_mean: Math.round(secondMean * 100) / 100,
              overall_mean: Math.round(mean * 100) / 100,
            };

          case "seasonality":
            return {
              analysis_type,
              has_seasonality: hasSeasonality,
              coefficient_of_variation: Math.round(cv * 1000) / 10 + "%",
              detected_frequency: effectiveData.freq,
              note: hasSeasonality
                ? "The data shows significant variation suggesting seasonal patterns."
                : "No strong seasonality detected based on coefficient of variation.",
            };

          case "anomalies":
            return {
              analysis_type,
              anomaly_count: anomalies.length,
              anomalies: anomalies.slice(0, 10).map((a) => ({
                date: a.date,
                value: Math.round(a.value * 100) / 100,
                deviation: Math.round(((a.value - mean) / std) * 100) / 100 + " std",
              })),
              threshold: "2.5 standard deviations",
              ...(anomalies.length > 10
                ? { note: `Showing first 10 of ${anomalies.length} anomalies.` }
                : {}),
            };

          default:
            return { error: "Unknown analysis type" };
        }
      },
    }),

    transform_data: tool({
      description:
        "Write a JavaScript function to extract dates and values from the raw file content. Use this when the file has multiple columns, unusual formats, or needs custom parsing. The function receives the raw content string and must return { dates: string[], values: number[], freq?: string }.",
      inputSchema: z.object({
        code: z
          .string()
          .describe(
            "JavaScript code defining function `function transformData(content) { ... return { dates: [...], values: [...], freq: 'D' }; }`. Will be called with raw file content."
          ),
        explanation: z
          .string()
          .describe("What this transformation does and why"),
      }),
      execute: async ({ code, explanation }) => {
        if (!rawFileContent) {
          return {
            error:
              "No raw file content available. File may be in binary format (Excel).",
          };
        }

        try {
          const sandboxResult = await sandboxTransformData(code, rawFileContent);

          if (sandboxResult.error) {
            return { error: sandboxResult.error };
          }

          // Store for other tools to use in this same request
          if (sandboxResult.dates && sandboxResult.values) {
            transformedDataRef.current = {
              dates: sandboxResult.dates,
              values: sandboxResult.values,
              freq: sandboxResult.freq ?? fileData?.freq ?? "D",
              filename: fileData?.filename,
            };
          }

          return {
            success: true,
            rows: sandboxResult.dates?.length ?? 0,
            freq: sandboxResult.freq ?? fileData?.freq ?? "D",
            dates: sandboxResult.dates?.slice(0, 3), // show first 3 as confirmation
            explanation,
          };
        } catch (err) {
          return {
            error: err instanceof Error ? err.message : "Sandbox call failed",
          };
        }
      },
    }),

    run_code: tool({
      description:
        "Execute JavaScript code in a sandboxed environment for data analysis, computation, or custom processing. The code can console.log results which will be returned as stdout.",
      inputSchema: z.object({
        code: z
          .string()
          .describe(
            "JavaScript code to execute. Use console.log() to output results."
          ),
        input: z
          .record(z.string(), z.unknown())
          .optional()
          .describe("Optional data available as the INPUT variable"),
        reason: z.string().describe("Why this code execution is needed"),
      }),
      execute: async ({ code, input, reason }) => {
        try {
          const result = await sandboxRunCode(code, input);
          return { ...result, reason };
        } catch (err) {
          return {
            error: err instanceof Error ? err.message : "Sandbox call failed",
            reason,
          };
        }
      },
    }),

    ...(webSearchEnabled
      ? {
          search_web: tool({
            description:
              "Search the web for information about exogenous variables, economic data, or domain knowledge relevant to the forecast",
            inputSchema: z.object({
              query: z.string().describe("Search query"),
              purpose: z
                .string()
                .describe("How this information will help the forecast"),
            }),
            execute: async ({ query, purpose }) => {
              const exaKey = process.env.EXA_API_KEY;

              if (!exaKey) {
                return {
                  error:
                    "Web search is not configured. EXA_API_KEY environment variable is not set.",
                  query,
                  purpose,
                };
              }

              try {
                const response = await fetch("https://api.exa.ai/search", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "x-api-key": exaKey,
                  },
                  body: JSON.stringify({
                    query,
                    numResults: 5,
                    useAutoprompt: true,
                    contents: { text: { maxCharacters: 300 } },
                  }),
                });

                if (!response.ok) {
                  return {
                    error: `Exa API error: ${response.status}`,
                    query,
                    purpose,
                  };
                }

                const data = await response.json();
                const results = (data.results ?? []).map(
                  (r: { title: string; url: string; text?: string }) => ({
                    title: r.title,
                    url: r.url,
                    snippet: r.text?.slice(0, 300) ?? "",
                  })
                );

                return { results, query, purpose };
              } catch (err) {
                const message = err instanceof Error ? err.message : "Search failed";
                return { error: message, query, purpose };
              }
            },
          }),
        }
      : {}),
  };
}
