"use client";

import { useEffect } from "react";
import { track } from "@/shared/lib/analytics";

const SESSION_KEY = "nixtla_session_id";

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";
  let sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

export function SessionTracker() {
  useEffect(() => {
    // Only fire session_start once per browser session
    const key = "nixtla_session_tracked";
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");

    const sessionId = getOrCreateSessionId();
    const nav = navigator as any;

    track({
      event: "session_start",
      properties: {
        session_id: sessionId,
        user_agent: navigator.userAgent,
        screen_width: screen.width,
        screen_height: screen.height,
        viewport_width: window.innerWidth,
        viewport_height: window.innerHeight,
        language: navigator.language,
        platform: navigator.platform || "",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        connection_type: nav.connection?.effectiveType || "",
        device_memory: nav.deviceMemory || null,
        hardware_concurrency: navigator.hardwareConcurrency || null,
      },
    });
  }, []);

  return null;
}
