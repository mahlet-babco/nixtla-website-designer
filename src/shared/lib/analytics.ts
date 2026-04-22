/**
 * Centralized analytics utility.
 *
 * Sends events to four destinations:
 * 1. GTM dataLayer -> GA4 picks up via tags
 * 2. Plausible custom events
 * 3. PostHog (product analytics, session replay)
 * 4. Supabase `logs` table (fire-and-forget POST)
 *
 * User identification:
 * - An anonymous_id is generated on first visit and persisted in localStorage
 * - When the user logs in, call identify() with their user info
 * - All events automatically include user_id (if identified) and anonymous_id
 * - On logout, call resetIdentity() to clear the identified user
 */

import { getPostHog } from "@/shared/lib/posthog";
import * as Sentry from "@sentry/nextjs";

// Well-known events for autocomplete. Accepts any string for flexibility.
type WellKnownEvent =
  | "page_view"
  | "signup"
  | "login"
  | "identify"
  | "cta_click"
  | "nav_link_clicked"
  | "footer_link_clicked"
  | "social_link_clicked"
  | "key_created"
  | "key_deleted"
  | "key_updated"
  | "rate_limit_changed"
  | "override_scheduled"
  | "waitlist_opened"
  | "waitlist_submitted"
  | "newsletter_submitted"
  | "forecast_generated"
  | "forecast_downloaded"
  | "file_uploaded"
  | "example_dataset_downloaded"
  | "account_updated"
  | "account_deletion_initiated"
  | "contact_sales_clicked"
  | "usage_period_changed"
  | "video_opened"
  | "video_closed"
  | "code_copied"
  | "theme_toggled"
  | "blog_post_clicked"
  | "blog_filter_clicked"
  | "blog_search"
  | "success_story_clicked"
  | "industry_card_clicked"
  | "careers_clicked"
  | "external_link_clicked"
  | "call_booked"
  | "runtime_error"
  | "page_not_found"
  | "carousel_navigated"
  | "free_trial_page_view";

type EventName = WellKnownEvent | (string & {});

interface TrackOptions {
  event: EventName;
  properties?: Record<string, unknown>;
}

interface IdentifiedUser {
  id: string;
  email?: string;
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    plausible?: (
      event: string,
      options?: { props?: Record<string, string | number | boolean> }
    ) => void;
  }
}

// ---- Identity state ----

const ANON_ID_KEY = "nixtla_anon_id";
const USER_ID_KEY = "nixtla_user_id";
const USER_EMAIL_KEY = "nixtla_user_email";

let identifiedUser: IdentifiedUser | null = null;

function getAnonymousId(): string {
  if (typeof window === "undefined") return "";
  let anonId = localStorage.getItem(ANON_ID_KEY);
  if (!anonId) {
    anonId = crypto.randomUUID();
    localStorage.setItem(ANON_ID_KEY, anonId);
  }
  return anonId;
}

/** Restore identity from localStorage on module load (for page refreshes). */
function restoreIdentity(): void {
  if (typeof window === "undefined") return;
  const storedId = localStorage.getItem(USER_ID_KEY);
  if (storedId) {
    identifiedUser = {
      id: storedId,
      email: localStorage.getItem(USER_EMAIL_KEY) || undefined,
    };
  }
}

/**
 * Identify the current user. Call this on login/signup.
 * Fires an "identify" event that links the anonymous_id to the user_id.
 */
export function identify(user: IdentifiedUser): void {
  if (typeof window === "undefined") return;
  identifiedUser = user;
  localStorage.setItem(USER_ID_KEY, user.id);
  if (user.email) localStorage.setItem(USER_EMAIL_KEY, user.email);

  // Push user identity to GTM for GA4 user-scoped dimensions
  if (window.dataLayer) {
    window.dataLayer.push({
      event: "set_user_properties",
      user_id: user.id,
      user_email_domain: user.email?.split("@")[1] || "",
    });
  }

  // PostHog user identification
  const ph = getPostHog();
  if (ph) {
    ph.identify(user.id, {
      email: user.email,
      email_domain: user.email?.split("@")[1] || "",
    });
  }

  // Sentry user context
  Sentry.setUser({ id: user.id, email: user.email });

  // Fire an identify event to link anonymous -> user
  track({
    event: "identify",
    properties: {
      method: "login",
    },
  });
}

/**
 * Clear the identified user. Call this on logout.
 * The anonymous_id is preserved so the device can still be tracked.
 */
export function resetIdentity(): void {
  if (typeof window === "undefined") return;
  identifiedUser = null;
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem(USER_EMAIL_KEY);
  const ph = getPostHog();
  if (ph) ph.reset();
  Sentry.setUser(null);
}

// ---- Tracking ----

// Events already sent via dedicated PostHog APIs — skip to avoid duplicates.
// $pageview is sent by PostHogPageviewTracker, $exception by captureError().
const POSTHOG_SKIP_EVENTS = new Set<EventName>(["page_view", "runtime_error"]);

export function track({ event, properties = {} }: TrackOptions): void {
  if (typeof window === "undefined") return;

  // Lazily restore identity on first track call (handles page refresh)
  if (!identifiedUser) restoreIdentity();

  const anonymousId = getAnonymousId();

  // Augment properties with identity
  const enrichedProps: Record<string, unknown> = {
    ...properties,
    anonymous_id: anonymousId,
    ...(identifiedUser?.id && { user_id: identifiedUser.id }),
    ...(identifiedUser?.email && {
      user_email_domain: identifiedUser.email.split("@")[1] || "",
    }),
  };

  // 1. GTM dataLayer (GA4 picks this up)
  if (window.dataLayer) {
    window.dataLayer.push({
      event,
      ...enrichedProps,
      // GA4 user_id for cross-device tracking
      ...(identifiedUser?.id && { user_id: identifiedUser.id }),
    });
  }

  // 2. Plausible custom events
  if (window.plausible) {
    const stringProps: Record<string, string> = {};
    for (const [k, v] of Object.entries(enrichedProps)) {
      if (v !== undefined && v !== null) {
        stringProps[k] = String(v);
      }
    }
    window.plausible(event, { props: stringProps });
  }

  // 3. PostHog — skip events already sent via dedicated PostHog APIs
  // $pageview is sent by PostHogPageviewTracker, $exception by captureError()
  if (!POSTHOG_SKIP_EVENTS.has(event)) {
    const ph = getPostHog();
    if (ph) {
      ph.capture(event, enrichedProps);
    }
  }

  // 4. Supabase logs table (fire-and-forget)
  fetch("/api/logs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event,
      properties: enrichedProps,
      page_url: window.location.href,
      referrer: document.referrer || null,
      user_id: identifiedUser?.id || null,
      anonymous_id: anonymousId,
    }),
  }).catch(() => {
    // Analytics should never break the app
  });
}

/**
 * Capture an error to both Sentry and PostHog.
 * Use this instead of calling Sentry.captureException directly.
 */
export function captureError(
  error: Error,
  context?: Record<string, unknown>
): void {
  // Sentry runs in both server and browser environments.
  Sentry.captureException(error, { extra: context });

  // PostHog and browser-only APIs require a window context.
  if (typeof window === "undefined") return;

  const ph = getPostHog();
  if (ph) {
    ph.capture("$exception", {
      $exception_message: error.message,
      $exception_type: error.name,
      ...context,
    });
  }

  track({
    event: "runtime_error",
    properties: { message: error.message, ...context },
  });
}
