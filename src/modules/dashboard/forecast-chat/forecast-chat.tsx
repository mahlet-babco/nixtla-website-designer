"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import { useStickToBottom } from "use-stick-to-bottom";
import {
  isTextUIPart,
  isToolUIPart,
  isReasoningUIPart,
  DefaultChatTransport,
  type UIMessage,
} from "ai";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Badge } from "@/shared/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Send, X, Globe, Key, Loader2, Bot, Plus } from "lucide-react";
import { FileUploader } from "./file-uploader";
import { ChatMessage } from "./chat-message";
import { CreateKeyDialog } from "@/modules/dashboard/create-key-dialog";
import { cn } from "@/shared/lib/utils";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import { supabase } from "@/shared/lib/supabase/client";
import { parseFile } from "@/shared/lib/timegpt-utils";

// ── Types ─────────────────────────────────────────────────────────────────

interface FileData {
  dates: string[];
  values: number[];
  freq: string;
  filename: string;
  rawContent?: string;
  sampleRows?: string;
  columns?: string[];
}

interface ApiKeyOption {
  id: string;
  name: string | null;
  value?: string; // may be absent if RLS restricts reading key values
}

interface ForecastChatProps {
  initialKeyId?: string;
  apiKeys?: ApiKeyOption[];
  /** Should resolve with { id, value } of the created key, or null on failure */
  onCreateKey?: (name: string) => Promise<{ id: string; value: string } | null>;
  teamId?: string;
}

function truncateKey(value: string): string {
  if (value.length <= 16) return value;
  return `${value.slice(0, 10)}...${value.slice(-6)}`;
}

// ── Suggestion chips ──────────────────────────────────────────────────────

const SUGGESTIONS = [
  "Forecast the next 30 days",
  "Show me seasonal patterns",
  "Compare models on this data",
  "Detect anomalies in my data",
];

// ── Welcome message ───────────────────────────────────────────────────────

function WelcomeScreen({
  onSuggestion,
  hasFile,
}: {
  onSuggestion: (s: string) => void;
  hasFile: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 px-4 text-center">
      <div className="rounded-full bg-surface p-4">
        <Bot className="h-8 w-8 text-ink-muted" />
      </div>

      <div className="space-y-1 max-w-sm">
        <h3 className="text-base font-semibold">TimeGPT Forecast Assistant</h3>
        <p className="text-sm text-ink-muted">
          Upload a time series file and ask me to generate forecasts, detect
          patterns, or analyze your data. I&apos;ll use TimeGPT under the hood.
        </p>
      </div>

      {!hasFile && (
        <p className="text-xs text-ink-muted bg-surface rounded-lg px-3 py-2 max-w-xs">
          Start by attaching a CSV, Excel, or JSON file using the paperclip icon
          below.
        </p>
      )}

      {hasFile && (
        <div className="flex flex-wrap gap-2 justify-center max-w-md">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => onSuggestion(s)}
              className="text-xs rounded-full border border-border px-3 py-1.5 hover:bg-hover transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Extract text content from UIMessage parts ────────────────────────────

function getMessageText(msg: UIMessage): string {
  return msg.parts
    .filter(isTextUIPart)
    .map((p) => p.text)
    .join("");
}

// ── Main component ────────────────────────────────────────────────────────

async function uploadFileToStorage(
  file: File,
  teamId: string
): Promise<string | null> {
  try {
    const path = `${teamId}/${Date.now()}_${file.name}`;
    const { error } = await supabase.storage
      .from("forecast-chat")
      .upload(path, file, { upsert: false });
    if (error) {
      console.warn("[ForecastChat] Storage upload failed:", error.message);
      return null;
    }
    const { data } = supabase.storage.from("forecast-chat").getPublicUrl(path);
    return data.publicUrl ?? null;
  } catch (err) {
    console.warn("[ForecastChat] Storage upload error:", err);
    return null;
  }
}

export function ForecastChat({
  initialKeyId = "",
  apiKeys,
  onCreateKey,
  teamId,
}: ForecastChatProps) {
  const { session } = useAuth();
  const [selectedKeyId, setSelectedKeyId] = useState(initialKeyId);
  const [fileData, setFileData] = useState<FileData | null>(null);
  const [webSearchEnabled, setWebSearchEnabled] = useState(true);
  const [inputValue, setInputValue] = useState("");
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);
  const [msgFileMap, setMsgFileMap] = useState<Map<string, FileData>>(
    new Map()
  );
  const [createKeyDialogOpen, setCreateKeyDialogOpen] = useState(false);
  const pendingMsgFileRef = useRef<FileData | null>(null);
  const prevMsgCountRef = useRef(0);
  const dragCounterRef = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  const { scrollRef, contentRef, scrollToBottom } = useStickToBottom();

  // Build transport with current state captured via refs so it stays current
  const selectedKeyIdRef = useRef(selectedKeyId);
  const fileDataRef = useRef<FileData | null>(fileData);
  const webSearchEnabledRef = useRef(webSearchEnabled);
  const sessionRef = useRef(session);
  selectedKeyIdRef.current = selectedKeyId;
  fileDataRef.current = fileData;
  webSearchEnabledRef.current = webSearchEnabled;
  sessionRef.current = session;

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      headers: () => ({
        Authorization: sessionRef.current?.access_token
          ? `Bearer ${sessionRef.current.access_token}`
          : "",
      }),
      body: () => ({
        apiKeyId: selectedKeyIdRef.current,
        fileData: fileDataRef.current
          ? {
              dates: fileDataRef.current.dates,
              values: fileDataRef.current.values,
              freq: fileDataRef.current.freq,
              filename: fileDataRef.current.filename,
            }
          : undefined,
        rawFileContent: fileDataRef.current?.rawContent,
        filePreview: fileDataRef.current
          ? {
              filename: fileDataRef.current.filename,
              freq: fileDataRef.current.freq,
              totalRows: fileDataRef.current.dates.length,
              columns: fileDataRef.current.columns ?? [],
              sampleRows: fileDataRef.current.sampleRows ?? "",
            }
          : undefined,
        webSearchEnabled: webSearchEnabledRef.current,
      }),
    }),
  });

  // Associate the active file with newly added user messages.
  // Scan all new messages to handle cases where assistant message arrives
  // in the same render batch as the user message.
  useEffect(() => {
    if (
      messages.length > prevMsgCountRef.current &&
      pendingMsgFileRef.current
    ) {
      for (let i = prevMsgCountRef.current; i < messages.length; i++) {
        const msg = messages[i];
        if (msg?.role === "user") {
          const captured = pendingMsgFileRef.current;
          setMsgFileMap((prev) => new Map(prev).set(msg.id, captured));
          pendingMsgFileRef.current = null;
          break;
        }
      }
    }
    prevMsgCountRef.current = messages.length;
  }, [messages]);

  const handleSend = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      pendingMsgFileRef.current = fileData;
      sendMessage({ text });
      setInputValue("");
      setTimeout(() => scrollToBottom(), 100);
    },
    [sendMessage, scrollToBottom, fileData]
  );

  const handleFormSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      handleSend(inputValue);
    },
    [handleSend, inputValue]
  );

  const handleSuggestion = useCallback(
    (suggestion: string) => {
      pendingMsgFileRef.current = fileData;
      sendMessage({ text: suggestion });
      setTimeout(() => scrollToBottom(), 100);
    },
    [sendMessage, scrollToBottom, fileData]
  );

  const handleFileLoaded = useCallback(
    async (data: FileData, rawFile: File) => {
      setFileData(data);
      if (teamId) {
        uploadFileToStorage(rawFile, teamId);
      }
    },
    [teamId]
  );

  const handleDismissFile = useCallback(() => {
    setFileData(null);
  }, []);

  const handleKeySelect = useCallback((keyId: string) => {
    if (keyId === "__create_new__") {
      setCreateKeyDialogOpen(true);
      return;
    }
    setSelectedKeyId(keyId);
  }, []);

  // Called by CreateKeyDialog — returns the value string for one-time display
  // while also selecting the newly created key by ID.
  const handleDialogCreateKey = useCallback(
    async (name: string): Promise<string | null> => {
      if (!onCreateKey) return null;
      const result = await onCreateKey(name);
      if (result) setSelectedKeyId(result.id);
      return result?.value ?? null;
    },
    [onCreateKey]
  );

  // ── Drag-and-drop handlers ─────────────────────────────────────────────
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDraggingOver(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current === 0) {
      setIsDraggingOver(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDraggingOver(false);
    setDropError(null);

    const file = e.dataTransfer.files[0];
    if (!file) return;

    try {
      const parsed = await parseFile(file);
      setFileData({
        dates: parsed.dates,
        values: parsed.values,
        freq: parsed.detectedFreq,
        filename: file.name,
        rawContent: parsed.rawContent,
        sampleRows: parsed.sampleRows,
        columns: parsed.columns,
      });
      if (teamId) {
        uploadFileToStorage(file, teamId);
      }
    } catch (err) {
      setDropError(err instanceof Error ? err.message : "Failed to parse file");
    }
  }, []);

  // Auto-clear drop error after 4 seconds
  useEffect(() => {
    if (!dropError) return;
    const t = setTimeout(() => setDropError(null), 4000);
    return () => clearTimeout(t);
  }, [dropError]);

  const isLoading = status === "submitted" || status === "streaming";
  const hasMessages = messages.length > 0;

  return (
    <div
      className={cn(
        "relative flex flex-col h-full min-h-0 bg-canvas overflow-hidden transition-colors",
        isDraggingOver && "bg-surface/5"
      )}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* ── Drag overlay ─────────────────────────────────────────────────── */}
      {isDraggingOver && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-surface backdrop-blur-sm pointer-events-none">
          <div className="rounded-full bg-accent/50 p-5">
            <Bot className="h-8 w-8" />
          </div>
          <p className="text-sm font-medium">Drop file to load time series</p>
          <p className="text-ink-muted">Supports CSV, Excel, JSON, TXT</p>
        </div>
      )}

      {/* Drop error toast */}
      {dropError && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-error shadow-lg">
          {dropError}
        </div>
      )}

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border shrink-0">
        <Bot className="h-4 w-4 text-ink-muted" />
        <span className="text-sm font-semibold">Forecast Chat</span>
      </div>

      {/* ── Messages area ────────────────────────────────────────────────── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto min-h-0 px-4 py-4">
        <div ref={contentRef} className="space-y-3">
          {!hasMessages ? (
            <WelcomeScreen
              onSuggestion={handleSuggestion}
              hasFile={!!fileData}
            />
          ) : (
            messages.map((msg) => {
              const textContent = getMessageText(msg);
              const toolParts = msg.parts.filter(isToolUIPart);
              const reasoningParts = msg.parts.filter(isReasoningUIPart);
              const fileAttachment =
                msg.role === "user" ? msgFileMap.get(msg.id) : undefined;

              return (
                <ChatMessage
                  key={msg.id}
                  message={{
                    id: msg.id,
                    role: msg.role as "user" | "assistant",
                    content: textContent,
                    toolParts,
                    reasoningParts,
                    fileAttachment: fileAttachment
                      ? {
                          filename: fileAttachment.filename,
                          freq: fileAttachment.freq,
                          totalRows: fileAttachment.dates.length,
                        }
                      : undefined,
                  }}
                />
              );
            })
          )}

          {/* Loading indicator */}
          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-ink-muted pl-1">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Thinking…</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="alert-error">
              {error.message ?? "An error occurred. Please try again."}
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom area ──────────────────────────────────────────────────── */}
      <div className="border-t border-border shrink-0 px-4 pb-4 pt-3 space-y-2">
        {/* File attachment badge */}
        {fileData && (
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className="flex items-center gap-1.5 text-xs pr-1.5"
            >
              <span className="truncate max-w-[180px]">
                {fileData.filename}
              </span>
              <span className="text-ink-muted">
                ({fileData.values.length} pts, {fileData.freq})
              </span>
              <button
                type="button"
                onClick={handleDismissFile}
                className="text-ink-muted hover:text-ink ml-0.5"
                title="Remove file"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          </div>
        )}

        {/* Input row */}
        <form
          ref={formRef}
          onSubmit={handleFormSubmit}
          className="flex items-center gap-2"
        >
          <FileUploader onFileLoaded={handleFileLoaded} disabled={isLoading} />

          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={
              fileData
                ? "Ask me to forecast, analyze, or detect patterns…"
                : "Upload a file first, then ask a question…"
            }
            className="flex-1 h-9 text-sm"
            disabled={isLoading}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(inputValue);
              }
            }}
          />

          <Button
            type="submit"
            size="icon"
            className="h-9 w-9 shrink-0"
            disabled={isLoading || !inputValue.trim()}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>

        {/* API Key + Web search row */}
        <div className="flex items-center gap-2">
          {/* API key select */}
          <Select value={selectedKeyId} onValueChange={handleKeySelect}>
            <SelectTrigger className="h-9 text-xs w-auto max-w-[200px] font-mono ">
              <Key className="h-3 w-3 text-ink-muted shrink-0" />
              <SelectValue placeholder="Select API key…" />
            </SelectTrigger>
            <SelectContent>
              {(apiKeys ?? []).length === 0 ? (
                <div className="px-2 py-1.5 text-xs text-ink-muted">
                  No API keys found
                </div>
              ) : (
                (apiKeys ?? []).map((key) => (
                  <SelectItem
                    key={key.id}
                    value={key.id}
                    className="text-xs font-mono"
                  >
                    {key.name
                      ? key.value
                        ? `${key.name} — ${truncateKey(key.value)}`
                        : key.name
                      : key.value
                        ? truncateKey(key.value)
                        : key.id.slice(0, 8)}
                  </SelectItem>
                ))
              )}
              {onCreateKey && (
                <>
                  <SelectSeparator />
                  <SelectItem
                    value="__create_new__"
                    className="text-xs text-ink-muted"
                  >
                    <Plus className="h-3 w-3 mr-1 inline-block" />
                    Create new key
                  </SelectItem>
                </>
              )}
            </SelectContent>
          </Select>

          {/* Web search toggle */}
          <button
            type="button"
            onClick={() => setWebSearchEnabled((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 h-9 text-xs transition-colors border shrink-0 hover:bg-hover",
              webSearchEnabled
                ? "bg-canvas/10 border-border/10 text-ink-muted"
                : "bg-surface border-border/10 text-ink-muted"
            )}
            title={
              webSearchEnabled ? "Disable web search" : "Enable web search"
            }
          >
            <Globe className="h-3 w-3" />
            <span>Web search {webSearchEnabled ? "on" : "off"}</span>
          </button>
        </div>
      </div>

      {/* Create Key Dialog */}
      {onCreateKey && (
        <CreateKeyDialog
          open={createKeyDialogOpen}
          onOpenChange={setCreateKeyDialogOpen}
          onCreateKey={handleDialogCreateKey}
        />
      )}
    </div>
  );
}
