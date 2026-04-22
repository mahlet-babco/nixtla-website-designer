// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://f48aa245c89c90abc8959986b6ce7314@o4510868708392960.ingest.us.sentry.io/4510868709179392",

  // Only enable in production — prevents 400 errors from the tunnel route
  // when the server-side Sentry handler is disabled in development.
  enabled: process.env.NODE_ENV === "production",

  integrations: [
    Sentry.replayIntegration(),
    // Only capture "warn" level here. "error" is intentionally excluded because
    // React error boundaries automatically call console.error for caught errors,
    // which are already captured via Sentry.captureException in the error boundary
    // itself. Including "error" here would send duplicate Sentry events for every
    // React render error.
    Sentry.captureConsoleIntegration({ levels: ["warn"] }),
    Sentry.browserTracingIntegration(),
  ],

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,
  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Define how likely Replay events are sampled.
  replaysSessionSampleRate: 0.1,

  // Define how likely Replay events are sampled when an error occurs.
  replaysOnErrorSampleRate: 1.0,

  // Enable sending user PII (Personally Identifiable Information)
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/options/#sendDefaultPii
  sendDefaultPii: true,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
