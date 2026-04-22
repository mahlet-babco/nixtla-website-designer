"use client";

import { useMemo, useState } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import {
  Loader2,
  Search,
  BarChart2,
  FileText,
  FileJson,
  FileSpreadsheet,
  File,
  Brain,
  ChevronDown,
  ChevronUp,
  Terminal,
} from "lucide-react";
import type {
  DynamicToolUIPart,
  UITools,
  ToolUIPart,
  ReasoningUIPart,
} from "ai";
import { ForecastChartCard, type ForecastData } from "./forecast-chart-card";
import { cn } from "@/shared/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────

type AnyToolPart = ToolUIPart<UITools> | DynamicToolUIPart;

interface FileAttachmentMeta {
  filename: string;
  freq: string;
  totalRows: number;
}

interface ChatMessageProps {
  message: {
    id: string;
    role: "user" | "assistant";
    content: string;
    toolParts?: AnyToolPart[];
    reasoningParts?: ReasoningUIPart[];
    fileAttachment?: FileAttachmentMeta;
  };
}

// ── Markdown rendering ────────────────────────────────────────────────────

function renderMarkdown(content: string): string {
  const raw = marked.parse(content, { async: false }) as string;
  if (typeof window === "undefined") return raw;
  return DOMPurify.sanitize(raw);
}

// ── Loading card ──────────────────────────────────────────────────────────

function ToolLoadingCard({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink-muted my-2">
      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      <span>{message}</span>
    </div>
  );
}

// ── File attachment card ──────────────────────────────────────────────────

function getFileIcon(filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (ext === "csv" || ext === "txt") return FileText;
  if (ext === "json") return FileJson;
  if (ext === "xlsx" || ext === "xls") return FileSpreadsheet;
  return File;
}

function FileAttachmentCard({ file }: { file: FileAttachmentMeta }) {
  const Icon = getFileIcon(file.filename);
  return (
    <div className="flex items-center gap-2 rounded-lg bg-accent border border-border px-3 py-2 text-xs mb-2">
      <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
      <div className="flex flex-col min-w-0">
        <span className="font-medium truncate max-w-[200px]">
          {file.filename}
        </span>
        <span className="opacity-70">
          {file.totalRows} rows · {file.freq}
        </span>
      </div>
    </div>
  );
}

// ── Thinking block ────────────────────────────────────────────────────────

function ThinkingBlock({ parts }: { parts: ReasoningUIPart[] }) {
  const [expanded, setExpanded] = useState(false);
  const text = parts
    .map((p) => p.text)
    .filter(Boolean)
    .join("\n\n");
  if (!text) return null;

  return (
    <div className="my-2 rounded-lg border border-border bg-surface">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:text-ink-muted transition-colors"
      >
        <Brain className="h-3.5 w-3.5 shrink-0" />
        <span className="font-medium">Thinking</span>
        <span className="flex-1 text-left truncate">
          {!expanded && text.slice(0, 60) + "…"}
        </span>
        {expanded ? (
          <ChevronUp className="h-3 w-3 shrink-0" />
        ) : (
          <ChevronDown className="h-3 w-3 shrink-0" />
        )}
      </button>
      {expanded && (
        <div className="px-3 pb-3 text-xs whitespace-pre-wrap leading-relaxed border-t border-border pt-2">
          {text}
        </div>
      )}
    </div>
  );
}

// ── Code execution card ───────────────────────────────────────────────────

function CodeExecutionCard({ result }: { result: Record<string, unknown> }) {
  const stdout = (result.stdout as string) ?? "";
  const stderr = (result.stderr as string) ?? "";
  const exitCode = (result.exitCode as number) ?? 0;
  const hasError = exitCode !== 0 || Boolean(result.error as string);

  return (
    <div
      className={cn(
        "rounded-none border my-2 text-xs font-mono",
        hasError
          ? "border-destructive/40 bg-destructive/5"
          : "border-border bg-surface"
      )}
    >
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
        <Terminal className="icon-sm" />
        <span className="text-xs font-sans font-semibold">Code Output</span>
        {hasError && (
          <span className="ml-auto text-destructive">exit {exitCode}</span>
        )}
      </div>
      {stdout && (
        <pre className="px-3 py-2 whitespace-pre-wrap overflow-x-auto max-h-48 overflow-y-auto">
          {stdout}
        </pre>
      )}
      {stderr && (
        <pre className="px-3 py-2 text-error whitespace-pre-wrap overflow-x-auto max-h-32 overflow-y-auto border-t border-destructive/20">
          {stderr}
        </pre>
      )}
    </div>
  );
}

// ── Analysis stats card ───────────────────────────────────────────────────

function AnalysisCard({ result }: { result: Record<string, unknown> }) {
  const analysisType = result.analysis_type as string;

  const title =
    analysisType === "summary"
      ? "Data Summary"
      : analysisType === "trend"
        ? "Trend Analysis"
        : analysisType === "seasonality"
          ? "Seasonality Analysis"
          : analysisType === "anomalies"
            ? "Anomaly Detection"
            : "Analysis";

  const stats = result.statistics as
    | Record<string, number | string>
    | undefined;

  return (
    <div className="rounded-none border border-border bg-surface px-3 py-2.5 my-2">
      <div className="flex items-center gap-2 mb-2">
        <BarChart2 className="icon-sm" />
        <span className="text-xs font-semibold">{title}</span>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-xs">
        {analysisType === "summary" && stats && (
          <>
            {result.series_length !== undefined && (
              <>
                <dt className="text-ink-muted">Length</dt>
                <dd className="form-label-wide">
                  {String(result.series_length)} points
                </dd>
              </>
            )}
            {(result.date_range as
              | { start: string; end: string }
              | undefined) && (
              <>
                <dt className="text-ink-muted">Range</dt>
                <dd className="form-label-wide">
                  {(result.date_range as { start: string; end: string }).start}{" "}
                  → {(result.date_range as { start: string; end: string }).end}
                </dd>
              </>
            )}
            {Object.entries(stats).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-ink-muted capitalize">{k}</dt>
                <dd className="font-medium">{String(v)}</dd>
              </div>
            ))}
          </>
        )}

        {analysisType === "trend" && (
          <>
            <dt className="text-ink-muted">Direction</dt>
            <dd className="font-medium capitalize col-span-1 sm:col-span-2">
              {String(result.trend_direction ?? "—")}
            </dd>
            <dt className="text-ink-muted">Change</dt>
            <dd className="form-label-wide">
              {String(result.trend_change_percent ?? "—")}
            </dd>
            <dt className="text-ink-muted">First half mean</dt>
            <dd className="form-label-wide">
              {String(result.first_half_mean ?? "—")}
            </dd>
            <dt className="text-ink-muted">Second half mean</dt>
            <dd className="form-label-wide">
              {String(result.second_half_mean ?? "—")}
            </dd>
          </>
        )}

        {analysisType === "seasonality" && (
          <>
            <dt className="text-ink-muted">Detected</dt>
            <dd className="form-label-wide">
              {result.has_seasonality ? "Yes" : "No"}
            </dd>
            <dt className="text-ink-muted">CV</dt>
            <dd className="form-label-wide">
              {String(result.coefficient_of_variation ?? "—")}
            </dd>
            {result.note && (
              <dd className="text-ink-muted col-span-full text-[0.625rem] mt-1">
                {String(result.note)}
              </dd>
            )}
          </>
        )}

        {analysisType === "anomalies" && (
          <>
            <dt className="text-ink-muted">Anomalies found</dt>
            <dd className="form-label-wide">
              {String(result.anomaly_count ?? 0)}
            </dd>
            {(
              result.anomalies as
                | Array<{ date: string; value: number; deviation: string }>
                | undefined
            )
              ?.slice(0, 3)
              .map((a, i) => (
                <div key={i} className="contents text-[0.625rem]">
                  <dt className="text-ink-muted">{a.date}</dt>
                  <dd className="col-span-1 sm:col-span-2">
                    {a.value}{" "}
                    <span className="text-ink-muted">({a.deviation})</span>
                  </dd>
                </div>
              ))}
          </>
        )}
      </dl>
    </div>
  );
}

// ── Web search result card ────────────────────────────────────────────────

function SearchResultCard({
  result,
}: {
  result: {
    results?: Array<{ title: string; url: string; snippet: string }>;
    query: string;
    error?: string;
  };
}) {
  return (
    <div className="rounded-none border border-border bg-surface px-3 py-2.5 my-2">
      <div className="flex items-center gap-2 mb-2">
        <Search className="icon-sm" />
        <span className="text-xs font-semibold">Web Search</span>
        <span className="text-xs truncate">&ldquo;{result.query}&rdquo;</span>
      </div>

      {result.error && <p className="text-xs">{result.error}</p>}

      {result.results && (
        <div className="space-y-2">
          {result.results.slice(0, 3).map((r, i) => (
            <div
              key={i}
              className="text-xs border-t border-border pt-2 first:border-0 first:pt-0"
            >
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium hover:underline line-clamp-1"
              >
                {r.title}
              </a>
              <p className="text-ink-muted line-clamp-2 mt-0.5">{r.snippet}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Tool part renderer ────────────────────────────────────────────────────

function ToolPartRenderer({ part }: { part: AnyToolPart }) {
  // Get toolName from the part regardless of its type
  const toolName =
    "toolName" in part
      ? part.toolName
      : (part as { type: string }).type.replace("tool-", "");
  const toolCallId = part.toolCallId;
  const state = part.state;

  if (toolName === "generate_forecast") {
    if (state === "input-streaming" || state === "input-available") {
      return <ToolLoadingCard message="Generating forecast with TimeGPT..." />;
    }
    if (state === "output-available" && "output" in part && part.output) {
      const resultData = part.output as ForecastData & { error?: string };
      if (resultData.error) {
        return (
          <div className="alert-error my-2">
            Forecast error: {resultData.error}
          </div>
        );
      }
      return (
        <ForecastChartCard
          data={resultData as ForecastData}
          id={`forecast-chart-${toolCallId}`}
        />
      );
    }
    if (state === "output-error") {
      return (
        <div className="alert-error my-2">
          {"errorText" in part ? part.errorText : "Forecast failed"}
        </div>
      );
    }
  }

  if (toolName === "search_web") {
    if (state === "input-streaming" || state === "input-available") {
      return <ToolLoadingCard message="Searching the web..." />;
    }
    if (state === "output-available" && "output" in part && part.output) {
      return (
        <SearchResultCard
          result={
            part.output as {
              results?: Array<{ title: string; url: string; snippet: string }>;
              query: string;
              error?: string;
            }
          }
        />
      );
    }
  }

  if (toolName === "analyze_data") {
    if (state === "input-streaming" || state === "input-available") {
      return <ToolLoadingCard message="Analyzing data..." />;
    }
    if (state === "output-available" && "output" in part && part.output) {
      const resultData = part.output as Record<string, unknown>;
      if (resultData.error) {
        return (
          <div className="alert-error my-2">{String(resultData.error)}</div>
        );
      }
      return <AnalysisCard result={resultData} />;
    }
  }

  if (toolName === "transform_data") {
    if (state === "input-streaming" || state === "input-available") {
      return (
        <ToolLoadingCard message="Generating data transformation code..." />
      );
    }
    if (state === "output-available" && "output" in part && part.output) {
      const result = part.output as Record<string, unknown>;
      if (result.error) {
        return (
          <div className="alert-error my-2">
            Transform error: {String(result.error)}
          </div>
        );
      }
      const rowCount =
        (result.rows as number) ?? (result.dates as unknown[])?.length ?? 0;
      return (
        <div className="rounded-none border border-border bg-surface px-3 py-2 my-2 text-xs flex items-center gap-2">
          <FileText className="icon-sm" />
          <span>Data transformed:</span>
          <span className="font-medium">{rowCount} rows extracted</span>
          {Boolean(result.freq) && (
            <span className="text-ink-muted">
              · freq: {String(result.freq)}
            </span>
          )}
        </div>
      );
    }
  }

  if (toolName === "run_code") {
    if (state === "input-streaming" || state === "input-available") {
      return <ToolLoadingCard message="Running code in sandbox..." />;
    }
    if (state === "output-available" && "output" in part && part.output) {
      return (
        <CodeExecutionCard result={part.output as Record<string, unknown>} />
      );
    }
  }

  return null;
}

// ── Main ChatMessage component ────────────────────────────────────────────

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";
  const htmlContent = useMemo(
    () => (message.content ? renderMarkdown(message.content) : ""),
    [message.content]
  );

  if (isUser) {
    return (
      <div className="flex w-full justify-end">
        <div className="max-w-[80%] flex flex-col items-end">
          <div className="rounded-2xl rounded-br-sm px-4 py-2.5 bg-accent">
            {message.fileAttachment && (
              <FileAttachmentCard file={message.fileAttachment} />
            )}
            <div
              className={cn(
                "prose prose-sm max-w-none prose-invert",
                "[&>p:last-child]:mb-0 [&>p:first-child]:mt-0",
                message.fileAttachment && "[&>p:first-child]:mt-2",
                "[&_pre]:border [&_code]:bg-accent",
                "[&_pre]:rounded-none [&_pre]:p-2 [&_code]:rounded [&_code]:px-1",
                "[&_ul]:my-1 [&_ol]:my-1"
              )}
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Assistant messages: full width so charts can expand
  return (
    <div className="flex w-full justify-start">
      <div className="w-full rounded-2xl rounded-bl-sm px-4 py-2.5 bg-surface">
        {message.reasoningParts && message.reasoningParts.length > 0 && (
          <ThinkingBlock parts={message.reasoningParts} />
        )}
        {message.content && (
          <div
            className={cn(
              "prose prose-sm max-w-none dark:prose-invert",
              "[&>p:last-child]:mb-0 [&>p:first-child]:mt-0",
              "[&_pre]:border [&_pre]:rounded [&_pre]:p-2",
              "[&_code]:bg-surface [&_code]:rounded-none [&_code]:px-1",
              "[&_ul]:my-1 [&_ol]:my-1",
              "[&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm"
            )}
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        )}
        {message.toolParts?.map((part) => (
          <ToolPartRenderer key={part.toolCallId} part={part} />
        ))}
      </div>
    </div>
  );
}
