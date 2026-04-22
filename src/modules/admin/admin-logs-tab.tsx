"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/shared/components/ui/button";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { getAccessToken } from "@/shared/lib/admin-utils";
import type { UserRow } from "./users-table";

interface LogEntry {
  id: string;
  created_at: string;
  event: string;
  properties: Record<string, unknown> | null;
  page_url: string | null;
  source: "admin" | "app";
}

interface LogsResponse {
  logs: LogEntry[];
  total: number;
  page: number;
  limit: number;
}

type LogFilter = "all" | "activity" | "auth" | "errors" | "admin";

const EVENT_COLORS: Record<string, string> = {
  // Auth events
  login_success: "text-brand",
  signup: "text-brand",
  logout: "text-brand",
  otp_requested: "text-brand",
  otp_verified: "text-brand",
  otp_failed: "text-error",
  oauth_started: "text-brand",
  identify: "text-brand",
  // Errors
  client_error: "text-error",
  runtime_error: "text-error",
  page_not_found: "text-error",
  // Admin
  "admin.key_created": "text-warning",
  "admin.key_updated": "text-warning",
  "admin.key_deleted": "text-warning",
  "admin.rate_limit_changed": "text-warning",
  "admin.override_scheduled": "text-warning",
};

function getEventColor(event: string): string {
  return EVENT_COLORS[event] || "text-ink-muted";
}

function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function PropertyPill({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-surface px-1.5 py-0.5 text-ink-muted">
      <span className="opacity-60">{label}:</span>
      <span className="truncate max-w-[200px]">{value}</span>
    </span>
  );
}

function LogEntryRow({ log }: { log: LogEntry }) {
  const props = log.properties || {};
  const inlineProps: { label: string; value: string }[] = [];

  if (props.method) inlineProps.push({ label: "method", value: String(props.method) });
  if (props.provider) inlineProps.push({ label: "provider", value: String(props.provider) });
  if (props.label) inlineProps.push({ label: "label", value: String(props.label) });
  if (props.section) inlineProps.push({ label: "section", value: String(props.section) });
  if (props.path) inlineProps.push({ label: "path", value: String(props.path) });
  if (props.message) inlineProps.push({ label: "error", value: String(props.message).slice(0, 80) });
  if (props.email_domain) inlineProps.push({ label: "domain", value: String(props.email_domain) });

  if (!props.path && log.page_url) {
    try {
      const url = new URL(log.page_url);
      inlineProps.push({ label: "page", value: url.pathname });
    } catch {
      // ignore malformed URLs
    }
  }

  return (
    <div className="flex items-start gap-3 px-4 py-2.5 border-b hover:bg-surface/30 transition-colors">
      {/* Timestamp */}
      <div className="shrink-0 w-16 text-right" title={new Date(log.created_at).toLocaleString()}>
        <span className="text-[10px] font-mono text-ink-muted">
          {formatRelativeTime(log.created_at)}
        </span>
      </div>

      {/* Event name */}
      <div className="shrink-0 w-36">
        <span className={cn("text-xs font-mono font-medium", getEventColor(log.event))}>
          {log.event}
        </span>
      </div>

      {/* Properties */}
      <div className="flex-1 flex flex-wrap gap-1 min-w-0">
        {inlineProps.map((p, i) => (
          <PropertyPill key={i} label={p.label} value={p.value} />
        ))}
      </div>

      {/* Source badge */}
      <div className="shrink-0">
        <span
          className={cn(
            "text-[9px] font-mono uppercase px-1.5 py-0.5",
            log.source === "admin"
              ? "bg-accent text-ink"
              : "bg-surface text-ink-muted"
          )}
        >
          {log.source}
        </span>
      </div>
    </div>
  );
}

const FILTER_LABELS: { value: LogFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "activity", label: "Activity" },
  { value: "auth", label: "Auth" },
  { value: "errors", label: "Errors" },
  { value: "admin", label: "Admin" },
];

export function AdminLogsTab({ user }: { user: UserRow }) {
  const [data, setData] = useState<LogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<LogFilter>("all");
  const limit = 50;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        type: filter,
      });

      const res = await fetch(`/api/admin/users/${user.id}/logs?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch logs");
      const json: LogsResponse = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch logs:", err);
    } finally {
      setLoading(false);
    }
  }, [user.id, page, filter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleFilterChange = (newFilter: LogFilter) => {
    setFilter(newFilter);
    setPage(1);
  };

  const totalPages = data ? Math.ceil(data.total / limit) : 0;

  return (
    <div className="space-y-4">
      {/* Filter tabs + refresh */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {FILTER_LABELS.map((f) => (
            <button
              key={f.value}
              onClick={() => handleFilterChange(f.value)}
              className={cn(
                "px-3 py-1.5 text-xs font-mono transition-colors",
                filter === f.value
                  ? "bg-ink text-canvas"
                  : "text-ink-muted hover:text-ink hover:bg-surface"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchLogs}
          disabled={loading}
          className="h-7 px-2"
        >
          <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
        </Button>
      </div>

      {/* Logs list */}
      <div className="border">
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3 border-b">
              <div className="h-3 bg-surface animate-pulse w-12" />
              <div className="h-3 bg-surface animate-pulse w-24" />
              <div className="h-3 bg-surface animate-pulse w-32" />
            </div>
          ))
        ) : !data?.logs.length ? (
          <div className="px-4 py-12 text-center text-sm text-ink-muted">
            No logs found for this user
          </div>
        ) : (
          data.logs.map((log) => <LogEntryRow key={log.id} log={log} />)
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-ink-muted">
          {data?.total ?? 0} log entries
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs text-ink-muted">
              {page} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
