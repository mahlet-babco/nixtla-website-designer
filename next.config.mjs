import bundleAnalyzer from "@next/bundle-analyzer";
import { withSentryConfig } from "@sentry/nextjs";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const blogUrl = new URL(
  process.env.NEXT_PUBLIC_BLOG_URL || "https://nixtla-blog.vercel.app"
);

const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: blogUrl.protocol.replace(":", ""),
        hostname: blogUrl.hostname,
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "badges.oneleet.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "models.dev",
        pathname: "/**",
      },
    ],
  },
  redirects: async () => {
    return [
      {
        source: "/\\*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/news/timegen1-on-azure",
        destination:
          "https://www.nixtla.io/docs/setup/azureai#timegen-1-quickstart-azure",
        permanent: true,
      },
      {
        source: "/open-source",
        destination: "https://www.nixtla.io/",
        permanent: true,
      },
      {
        source: "/customer-stories",
        destination: "/success-stories",
        permanent: true,
      },
      {
        source: "/customer-stories/:path+",
        destination: "/success-stories/:path+",
        permanent: true,
      },
      {
        source: "/news/time-gpt-launch",
        destination: "/",
        permanent: true,
      },
      {
        source: "/timegpt",
        destination: "/",
        permanent: true,
      },
      {
        source: "/about",
        destination: "/company",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        // Docs pages are powered by Mintlify — apply only basic security
        // headers and a relaxed CSP so Mintlify CDN/analytics can load.
        source: "/docs/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.mintlify.com https://*.mintcdn.com https://plausible.io https://*.googletagmanager.com https://cdn.vercel-insights.com https://va.vercel-analytics.com https://va.vercel-scripts.com https://static.cloudflareinsights.com https://*.crazyegg.com https://*.posthog.com https://d.nixtla.io https://*.partnerstack.com https://*.hs-scripts.com https://*.hs-analytics.net https://*.hsforms.net https://*.hubspot.com https://*.hsadspixel.net https://*.hs-banner.com https://*.hscollectedforms.net https://*.g2.com https://widget.intercom.io https://*.intercomcdn.com https://challenges.cloudflare.com https://vercel.live https://*.vercel.live; connect-src 'self' https://*.mintlify.com https://*.mintcdn.com https://d3gk2c5xim1je2.cloudfront.net https://plausible.io https://api.hubapi.com https://*.hubspot.com https://*.hscollectedforms.net https://*.supabase.co wss://*.supabase.co https://cdn.vercel-insights.com https://va.vercel-analytics.com https://analytics.google.com https://www.google-analytics.com https://va.vercel-scripts.com https://cloudflareinsights.com https://*.crazyegg.com https://*.posthog.com https://d.nixtla.io https://*.partnerstack.com https://try.nixtla.io https://*.g2.com https://widget.intercom.io https://api-iam.intercom.io https://*.intercom.io https://*.intercomcdn.com https://pepy.tech wss://*.intercom.io https://*.doubleclick.net https://challenges.cloudflare.com https://vercel.live https://*.vercel.live; img-src 'self' https://randomuser.me https://*.mintcdn.com https://mintcdn.com https://d3gk2c5xim1je2.cloudfront.net https://nixtla-blog.vercel.app ${blogUrl.origin} https://raw.githubusercontent.com https://github.com https://www.google.com https://www.google.com.mx https://www.google-analytics.com https://www.googletagmanager.com https://track.hubspot.com https://*.hsforms.com https://*.intercomcdn.com https://static.intercomassets.com https://colab.research.google.com https://*.g2.com https://images.g2crowd.com https://img.logo.dev https://*.googleusercontent.com data: blob:; font-src 'self' https://*.mintcdn.com https://d3gk2c5xim1je2.cloudfront.net https://cdn.jsdelivr.net https://fonts.cdnfonts.com https://*.intercomcdn.com https://*.mintlify.com https://fonts.gstatic.com; style-src 'self' 'unsafe-inline'; frame-src 'self' https://*.intercom.io https://www.youtube.com https://*.g2.com https://forms.hsforms.com https://js.hsforms.net https://challenges.cloudflare.com https://vercel.live https://*.vercel.live; worker-src blob: 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests`,
          },
        ],
      },
      {
        source: "/((?!docs/).*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://plausible.io https://*.googletagmanager.com https://*.hsforms.net https://*.hubspot.com https://*.hs-scripts.com https://*.hs-analytics.net https://*.hs-banner.com https://*.hscollectedforms.net https://*.hsadspixel.net https://cdn.vercel-insights.com https://va.vercel-analytics.com https://va.vercel-scripts.com https://*.crazyegg.com https://*.posthog.com https://d.nixtla.io https://*.partnerstack.com https://*.g2.com https://widget.intercom.io https://*.intercomcdn.com https://*.mintlify.com https://*.mintcdn.com https://*.hsappstatic.net https://*.hubspotusercontent-na1.net https://static.cloudflareinsights.com https://challenges.cloudflare.com https://vercel.live https://*.vercel.live; connect-src 'self' https://plausible.io https://*.mintlify.com https://*.mintcdn.com https://cloudflareinsights.com https://api.hubapi.com https://forms.hsforms.com https://hubspot-forms-static-embed.s3.amazonaws.com https://*.hubspot.com https://*.hscollectedforms.net https://api.nixtla.io https://api.exa.ai https://status.nixtla.io https://img.shields.io https://*.supabase.co wss://*.supabase.co https://o4510868708392960.ingest.us.sentry.io https://api.anthropic.com https://*.modal.com https://nixtla-blog.vercel.app ${blogUrl.origin} https://cdn.vercel-insights.com https://va.vercel-analytics.com https://analytics.google.com https://www.google-analytics.com https://www.googletagmanager.com https://*.googletagmanager.com https://va.vercel-scripts.com https://*.crazyegg.com https://*.posthog.com https://d.nixtla.io https://*.partnerstack.com https://try.nixtla.io https://*.g2.com https://widget.intercom.io https://api-iam.intercom.io https://*.intercom.io https://*.intercomcdn.com https://pepy.tech wss://*.intercom.io https://grsm.io https://*.grsm.io https://partnerlinks.io https://*.partnerlinks.io https://*.doubleclick.net https://challenges.cloudflare.com https://vercel.live https://*.vercel.live; img-src 'self' https://randomuser.me https://badges.oneleet.com https://nixtla-blog.vercel.app ${blogUrl.origin} https://models.dev https://track.hubspot.com https://*.hsforms.com https://www.google-analytics.com https://www.googletagmanager.com https://www.google.com https://www.google.com.mx https://raw.githubusercontent.com https://mintcdn.com https://*.mintcdn.com https://github.com https://d3gk2c5xim1je2.cloudfront.net https://img.logo.dev https://*.googleusercontent.com https://*.g2.com https://media.brand.dev https://images.g2crowd.com https://deifkwefumgah.cloudfront.net https://*.intercomcdn.com https://static.intercomassets.com https://colab.research.google.com data: blob:; font-src 'self' https://d3gk2c5xim1je2.cloudfront.net https://cdn.jsdelivr.net https://fonts.cdnfonts.com https://fonts.gstatic.com https://*.hubspot.net https://*.intercomcdn.com https://*.mintlify.com https://*.mintcdn.com; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; frame-src 'self' https://forms.hsforms.com https://js.hsforms.net https://*.g2.com https://www.youtube.com https://*.intercom.io https://challenges.cloudflare.com https://vercel.live https://*.vercel.live; worker-src blob: 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://api.hubapi.com https://forms.hsforms.com https://*.hsforms.com https://*.hubspot.com https://*.hsforms.net; upgrade-insecure-requests`,
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/pxy/js/script.js",
        destination: "https://plausible.io/js/script.js",
      },
      {
        source: "/pxy/api/event",
        destination: "https://plausible.io/api/event",
      },
    ];
  },
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "recharts",
      "react-syntax-highlighter",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-select",
      "@radix-ui/react-collapsible",
      "motion",
    ],
  },
};

export default withSentryConfig(withBundleAnalyzer(nextConfig), {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "nixtla-web",

  project: "javascript-nextjs",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});
