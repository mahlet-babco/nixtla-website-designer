import posthog from "posthog-js";

let initialized = false;

function isProduction(): boolean {
  // Safe: only called from initPostHog() which already returns when window is undefined
  const h = window.location.hostname;
  return h === "nixtla.io" || h.endsWith(".nixtla.io");
}

/**
 * Initialize PostHog. Call only after cookie consent is accepted.
 * Safe to call multiple times — only initializes once.
 */
export function initPostHog(): void {
  if (typeof window === "undefined" || initialized) return;

  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;

  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://d.nixtla.io";
  const production = isProduction();

  posthog.init(key, {
    api_host: host,
    ui_host: "https://us.posthog.com",
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: true,
    persistence: "localStorage+cookie",
    session_recording: production
      ? {
          maskAllInputs: false,
          maskInputOptions: {
            password: true,
          },
          maskTextSelector: '[data-posthog-mask], [type="password"]',
        }
      : undefined,
    disable_session_recording: !production,
  });

  posthog.register({
    environment: production ? "production" : "development",
  });

  initialized = true;
}

/**
 * Get the PostHog instance. Returns null if not initialized (SSR or no consent).
 * Does NOT auto-initialize — call initPostHog() first after consent.
 */
export function getPostHog() {
  if (typeof window === "undefined" || !initialized) return null;
  return posthog;
}
