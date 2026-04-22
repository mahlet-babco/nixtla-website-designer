"use client";

import { useEffect } from "react";
import { track } from "@/shared/lib/analytics";

// Deduplicate: don't send the same error message more than once per minute
const recentErrors = new Map<string, number>();
const DEDUP_WINDOW_MS = 60_000;

function shouldTrack(message: string): boolean {
  const now = Date.now();
  const last = recentErrors.get(message);
  if (last && now - last < DEDUP_WINDOW_MS) return false;
  recentErrors.set(message, now);
  // Prune old entries to prevent memory leak
  if (recentErrors.size > 100) {
    for (const [key, time] of recentErrors) {
      if (now - time > DEDUP_WINDOW_MS) recentErrors.delete(key);
    }
  }
  return true;
}

export function ClientErrorTracker() {
  useEffect(() => {
    function handleError(event: ErrorEvent) {
      const message = event.message || "Unknown error";
      if (!shouldTrack(message)) return;
      track({
        event: "client_error",
        properties: {
          message,
          source: event.filename || "",
          line: event.lineno || 0,
          col: event.colno || 0,
          stack: event.error?.stack?.slice(0, 1000) || "",
        },
      });
    }

    function handleRejection(event: PromiseRejectionEvent) {
      const message =
        event.reason?.message || String(event.reason || "Unhandled rejection");
      if (!shouldTrack(message)) return;
      track({
        event: "client_error",
        properties: {
          message,
          type: "unhandled_rejection",
          stack: event.reason?.stack?.slice(0, 1000) || "",
        },
      });
    }

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);
    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  return null;
}
