import type React from "react";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { ThemeProvider } from "@/shared/context/theme-provider-context";
import { CookieConsentProvider } from "@/shared/context/cookie-consent-context";
import ConditionalGTM from "@/shared/components/tracker-metrics/conditional-gtm";
import CookieBanner from "@/shared/components/cookies-banner/cookies-banner";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import LayoutWrapper from "@/modules/layout/layout-wrapper";
import WaitlistSheet from "@/shared/components/waitlist-sheet/waitlist-sheet";
import { PageViewTracker } from "@/shared/components/tracker-metrics/page-view-tracker";
import { GlobalClickTracker } from "@/shared/components/tracker-metrics/global-click-tracker";
import { ClientErrorTracker } from "@/shared/components/ClientErrorTracker";
import { SessionTracker } from "@/shared/components/SessionTracker";
import { getGithubStars } from "@/shared/lib/get-github-stars";
import { getTotalDownloads } from "@/shared/lib/get-total-downloads";
import { OSSMetricsProvider } from "@/shared/context/github-stars-context";
import { AuthProvider } from "@/shared/lib/supabase/auth-context";
import { PostHogProvider } from "@/shared/components/posthog-provider";

export const metadata = {
  title: {
    template: "%s | Nixtla | Time Series Forecasting",
    default: "Nixtla | Time Series Forecasting",
  },
  keywords: [
    "forecasting",
    "anomaly detection",
    "time series",
    "machine learning",
    "artificial intelligence",
  ],
  description:
    "Forecasting & Anomaly Detection: accurate predictions and detect anomalies with Nixtla's industry-leading solutions",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Nixtla | State of the Art Forecasting",
    description:
      "Forecasting & Anomaly Detection: accurate predictions and detect anomalies with Nixtla's industry-leading solutions",
    url: "https://www.nixtla.io",
    siteName: "Nixtla",
    images: [
      {
        url: "https://www.nixtla.io/img/og-default.webp",
        width: 2048,
        height: 1152,
        alt: "Nixtla — AI-Powered Time Series Forecasting Platform",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nixtla | State of the Art Forecasting",
    description:
      "Forecasting & Anomaly Detection: accurate predictions and detect anomalies with Nixtla's industry-leading solutions",
    images: ["https://www.nixtla.io/img/og-default.webp"],
    creator: "@nixtlainc",
  },
  robots: {
    index: true,
    follow: true,
  },
  metadataBase: new URL("https://www.nixtla.io"),
  verification: {
    google: "7Rxmuq9_PEfUB0kkWrkelbdx_3EQ-LzhyQv_WaLmSJU",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [stars, downloads] = await Promise.all([
    getGithubStars(),
    getTotalDownloads(),
  ]);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />

        {/* ── Preconnect / DNS-prefetch for third-party origins ─────────── */}
        {/* Google Tag Manager & GA4 */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://www.google-analytics.com" />
        <link rel="dns-prefetch" href="https://www.google-analytics.com" />
        {/* HubSpot */}
        <link rel="preconnect" href="https://js.hs-scripts.com" />
        <link rel="dns-prefetch" href="https://js.hs-scripts.com" />
        <link rel="dns-prefetch" href="https://forms.hsforms.com" />
        {/* Plausible preconnect only on production to avoid CORS errors on
            preview deployments when Vercel protection bypass headers are active */}
        {process.env.VERCEL_ENV === "production" && (
          <>
            <link rel="preconnect" href="https://plausible.io" />
            <link rel="dns-prefetch" href="https://plausible.io" />
          </>
        )}
        <link
          rel="preload"
          href="/fonts/PPNeueMontreal-Medium.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/PPNeueMontreal-Book.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/PPSupplyMono-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/img/backgrounds/bg-chat.webp"
          as="image"
          type="image/webp"
          fetchPriority="high"
        />
        <Script
          defer
          data-domain="nixtla.io"
          data-api="/pxy/api/event"
          src="/pxy/js/script.js"
          strategy="afterInteractive"
        />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-canvas focus:text-ink focus:border focus:border-border"
        >
          Skip to main content
        </a>
        <Analytics />
        <SpeedInsights />

        <CookieConsentProvider>
          <PostHogProvider>
            <ConditionalGTM />
            <CookieBanner />

            <Suspense fallback={null}>
              <WaitlistSheet />
            </Suspense>
            <PageViewTracker />
            <GlobalClickTracker />
            <ClientErrorTracker />
            <SessionTracker />

            <OSSMetricsProvider stars={stars} downloads={downloads}>
            <ThemeProvider>
              <AuthProvider>
                <LayoutWrapper>{children}</LayoutWrapper>
              </AuthProvider>
            </ThemeProvider>
            </OSSMetricsProvider>
          </PostHogProvider>
        </CookieConsentProvider>
      </body>
    </html>
  );
}
