"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

import { getPostHog, initPostHog } from "@/shared/lib/posthog";
import { useCookieConsent } from "@/shared/context/cookie-consent-context";

function PostHogPageviewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { consent } = useCookieConsent();

  useEffect(() => {
    if (consent !== "accepted") return;
    const posthog = getPostHog();
    if (!posthog || !pathname) return;

    let url = window.origin + pathname;
    if (searchParams?.toString()) {
      url += "?" + searchParams.toString();
    }

    posthog.capture("$pageview", { $current_url: url });
  }, [pathname, searchParams, consent]);

  return null;
}

/**
 * Intercept console.error and console.warn to forward to PostHog.
 * Only patches once, restores on unmount.
 *
 * Re-entrancy guard: PostHog occasionally emits its own console.warn internally
 * (e.g. for rate limiting or feature flag warnings). Without a guard this causes
 * infinite recursion: patched warn → ph.capture() → PostHog warn → patched warn
 * → … The `isCapturing` flag short-circuits that cycle by passing through to the
 * original method when a capture is already in-flight.
 */
function useConsoleCapture(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const originalError = console.error;
    const originalWarn = console.warn;

    let isCapturingError = false;
    let isCapturingWarn = false;

    console.error = (...args: unknown[]) => {
      originalError.apply(console, args);
      if (isCapturingError) return;
      const ph = getPostHog();
      if (ph) {
        isCapturingError = true;
        try {
          ph.capture("console_error", {
            message: args.map(String).join(" ").slice(0, 1000),
          });
        } finally {
          isCapturingError = false;
        }
      }
    };

    console.warn = (...args: unknown[]) => {
      originalWarn.apply(console, args);
      if (isCapturingWarn) return;
      const ph = getPostHog();
      if (ph) {
        isCapturingWarn = true;
        try {
          ph.capture("console_warning", {
            message: args.map(String).join(" ").slice(0, 1000),
          });
        } finally {
          isCapturingWarn = false;
        }
      }
    };

    return () => {
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, [enabled]);
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const { consent } = useCookieConsent();
  const accepted = consent === "accepted";
  const initializedRef = useRef(false);

  // Initialize PostHog synchronously before children render their effects.
  // This ensures PostHogPageviewTracker's effect can find an initialized
  // PostHog instance on the very first accepted render.
  if (accepted && !initializedRef.current) {
    initPostHog();
    initializedRef.current = true;
  }

  // Sync PostHog opt-in/opt-out with consent state changes.
  // Without this, autocapture/session recording would continue after consent withdrawal.
  useEffect(() => {
    const ph = getPostHog();
    if (!ph) return;
    if (accepted) {
      ph.opt_in_capturing();
    } else {
      ph.opt_out_capturing();
    }
  }, [accepted]);

  useConsoleCapture(accepted);

  return (
    <>
      <Suspense fallback={null}>
        <PostHogPageviewTracker />
      </Suspense>
      {children}
    </>
  );
}
