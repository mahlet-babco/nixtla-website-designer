"use client";

import { useRef, useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Paperclip, X, Loader2, AlertCircle } from "lucide-react";
import { parseFile } from "@/shared/lib/timegpt-utils";
import { cn } from "@/shared/lib/utils";

interface FileUploaderProps {
  onFileLoaded: (
    data: {
      dates: string[];
      values: number[];
      freq: string;
      filename: string;
      rawContent?: string;
      sampleRows?: string;
      columns?: string[];
    },
    rawFile: File
  ) => void;
  disabled?: boolean;
}

export function FileUploader({ onFileLoaded, disabled }: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    try {
      const result = await parseFile(file);
      onFileLoaded(
        {
          dates: result.dates,
          values: result.values,
          freq: result.detectedFreq,
          filename: file.name,
          rawContent: result.rawContent,
          sampleRows: result.sampleRows,
          columns: result.columns,
        },
        file
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file");
    } finally {
      setLoading(false);
      // Reset input so same file can be re-selected
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleClearError = () => setError(null);

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.json,.xlsx,.xls,.txt"
        className="sr-only"
        onChange={handleChange}
        disabled={disabled || loading}
      />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(
          "h-9 w-9 shrink-0",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        onClick={() => inputRef.current?.click()}
        disabled={disabled || loading}
        title="Attach time series file"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Paperclip className="h-4 w-4" />
        )}
      </Button>

      {/* Inline error tooltip */}
      {error && (
        <div className="absolute bottom-full mb-2 left-0 z-10 w-56 rounded-md border border-border bg-surface shadow-md p-2 text-xs text-error flex items-start gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={handleClearError}
            className="text-ink-muted hover:text-ink"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}
