"use client";

import { useState, useRef, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { Button } from "@/shared/components/ui/button";
import { Textarea } from "@/shared/components/ui/textarea";
import { Badge } from "@/shared/components/ui/badge";
import { Upload, FileText, Database, AlertCircle } from "lucide-react";
import { ResponsiveContainer, LineChart, Line } from "recharts";
import {
  parseFile,
  parseCSVText,
  DEMO_DATASETS,
  type DemoDataset,
} from "@/shared/lib/timegpt-utils";
import { cn } from "@/shared/lib/utils";

interface DataInputProps {
  onDataLoaded: (dates: string[], values: number[], freq: string) => void;
}

const SAMPLE_CSV = `date,value
2023-01-01,100
2023-02-01,120
2023-03-01,115
2023-04-01,130
2023-05-01,145
2023-06-01,140
2023-07-01,160
2023-08-01,175
2023-09-01,165
2023-10-01,180
2023-11-01,170
2023-12-01,195`;

// ─── Sparkline preview for demo datasets ────────────────────────────────────

function Sparkline({ values }: { values: number[] }) {
  const stride = Math.max(1, Math.floor(values.length / 40));
  const data = values
    .filter((_, i) => i % stride === 0)
    .map((v, i) => ({ i, v }));

  return (
    <ResponsiveContainer width="100%" height={48}>
      <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
        <Line
          type="monotone"
          dataKey="v"
          stroke="var(--alt)"
          dot={false}
          strokeWidth={1.5}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

// ─── File preview table ───────────────────────────────────────────────────────

function DataPreview({ dates, values }: { dates: string[]; values: number[] }) {
  const rows = Math.min(5, dates.length);
  return (
    <div className="mt-3 overflow-x-auto not-prose">
      <table>
        <thead>
          <tr>
            <th className="text-left">/ Date</th>
            <th>/ Value</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, i) => (
            <tr key={i}>
              <td className="text-left">{dates[i]}</td>
              <td>{values[i]}</td>
            </tr>
          ))}
          {dates.length > 5 && (
            <tr>
              <td colSpan={2} className="text-center text-ink-muted">
                … {dates.length - 5} more rows
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ─── Demo dataset card ────────────────────────────────────────────────────────

function DemoCard({
  dataset,
  onSelect,
}: {
  dataset: DemoDataset;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className="w-full text-left rounded-none border border-border bg-canvas p-3 hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <p className="text-sm font-medium leading-tight">{dataset.name}</p>
        <Badge variant="outline" className="shrink-0 text-[0.625rem] font-mono">
          {dataset.freq}
        </Badge>
      </div>
      <p className="text-xs text-ink-muted mb-2 leading-snug">
        {dataset.description}
      </p>
      <Sparkline values={dataset.values} />
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function DataInput({ onDataLoaded }: DataInputProps) {
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    dates: string[];
    values: number[];
  } | null>(null);
  const [manualText, setManualText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setLoading(true);
      try {
        const { dates, values, detectedFreq } = await parseFile(file);
        setFileName(file.name);
        setPreview({ dates, values });
        onDataLoaded(dates, values, detectedFreq);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to parse file");
        setFileName(null);
        setPreview(null);
      } finally {
        setLoading(false);
      }
    },
    [onDataLoaded]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleManualParse = () => {
    setError(null);
    if (!manualText.trim()) {
      setError("Please paste some CSV data first.");
      return;
    }
    try {
      const { dates, values, detectedFreq } = parseCSVText(manualText);
      setPreview({ dates, values });
      onDataLoaded(dates, values, detectedFreq);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse data");
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle>Data Input</CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <Tabs defaultValue="upload">
          <TabsList className="w-full">
            <TabsTrigger value="upload" className="flex-1">
              <Upload className="h-3.5 w-3.5 mr-1.5" />
              Upload
            </TabsTrigger>
            <TabsTrigger value="demo" className="flex-1">
              <Database className="h-3.5 w-3.5 mr-1.5" />
              Demo
            </TabsTrigger>
            <TabsTrigger value="manual" className="flex-1">
              <FileText className="h-3.5 w-3.5 mr-1.5" />
              Manual
            </TabsTrigger>
          </TabsList>

          {/* ── Upload Tab ──────────────────────────────────────────────── */}
          <TabsContent value="upload" className="mt-3">
            <div
              className={cn(
                "relative rounded-none border-2 border-dashed border-input-border p-6 text-center cursor-pointer transition-colors flex flex-col items-center justify-center min-h-[380px]",
                dragOver
                  ? "border-border bg-surface"
                  : "border-border hover:bg-surface"
              )}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) =>
                e.key === "Enter" && fileInputRef.current?.click()
              }
              aria-label="Upload file"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json,.xlsx,.xls,.txt"
                className="sr-only"
                onChange={onFileInput}
              />
              <Upload className="h-8 w-8 mx-auto mb-2 text-ink-muted" />
              {loading ? (
                <p className="text-sm text-ink-muted">Parsing file…</p>
              ) : fileName ? (
                <>
                  <p className="text-sm font-medium">{fileName}</p>
                  <p className="text-xs text-ink-muted mt-1">
                    Click to replace
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium">
                    Drop file here or click to browse
                  </p>
                  <p className="text-xs text-ink-muted mt-1">
                    CSV, JSON, XLSX, XLS, TXT supported
                  </p>
                </>
              )}
            </div>

            {error && (
              <div className="mt-2 flex items-start gap-2 text-error text-xs">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            {preview && !error && (
              <DataPreview dates={preview.dates} values={preview.values} />
            )}
          </TabsContent>

          {/* ── Demo Tab ────────────────────────────────────────────────── */}
          <TabsContent value="demo" className="mt-3">
            <div className="grid gap-3">
              {DEMO_DATASETS.map((dataset) => (
                <DemoCard
                  key={dataset.name}
                  dataset={dataset}
                  onSelect={() => {
                    setPreview({
                      dates: dataset.dates,
                      values: dataset.values,
                    });
                    setError(null);
                    onDataLoaded(dataset.dates, dataset.values, dataset.freq);
                  }}
                />
              ))}
            </div>

            {preview && (
              <DataPreview dates={preview.dates} values={preview.values} />
            )}
          </TabsContent>

          {/* ── Manual Tab ──────────────────────────────────────────────── */}
          <TabsContent value="manual" className="mt-3 space-y-3">
            <div className="flex items-center justify-between">
              <p>Paste CSV data with a date column and a value column.</p>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs font-sans normal-case"
                onClick={() => setManualText(SAMPLE_CSV)}
              >
                Use sample data
              </Button>
            </div>

            <Textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={`date,value\n2023-01-01,100\n2023-02-01,120\n...`}
              className="font-mono text-xs min-h-[160px] resize-y"
            />

            {error && (
              <div className="flex items-start gap-2 text-error text-xs">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            <Button onClick={handleManualParse} size="sm" className="w-full">
              Load Data
            </Button>

            {preview && !error && (
              <DataPreview dates={preview.dates} values={preview.values} />
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
