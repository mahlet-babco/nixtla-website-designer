module.exports = {
  ci: {
    assert: {
      assertions: {
        // ── Core score thresholds ─────────────────────────────────────
        // Performance: LCP bottleneck is 3.7MB client JS bundle (ChatInput 'use client').
        // Improvements: preconnect hints for GTM/GA4/HubSpot, Plausible deferred to lazyOnload,
        // lazy-loading enforced on all below-fold images. Bundle refactoring deferred to separate PR.
        "categories:performance": ["warn", { minScore: 0.3 }],
        // Accessibility: measured 0.95–0.97 after heading, contrast, and aria fixes.
        "categories:accessibility": ["error", { minScore: 0.92 }],
        // Best Practices: measured 0.78 on preview deployments. x-vercel-protection-bypass
        // header leaks into third-party requests (GTM, GA4) causing CORS errors — structural.
        "categories:best-practices": ["error", { minScore: 0.73 }],
        // SEO: measured 0.66 on preview deployments. Vercel preview deploys receive
        // x-robots-tag: noindex by default which caps the SEO score structurally.
        "categories:seo": ["error", { minScore: 0.65 }],

        // ── Core Web Vitals ───────────────────────────────────────────
        // Largest Contentful Paint < 2.5s (Good)
        "largest-contentful-paint": ["warn", { maxNumericValue: 2500 }],
        // Total Blocking Time < 200ms (Good proxy for FID/INP)
        "total-blocking-time": ["warn", { maxNumericValue: 200 }],
        // Cumulative Layout Shift < 0.1 (Good)
        "cumulative-layout-shift": ["warn", { maxNumericValue: 0.1 }],
        // First Contentful Paint < 1.8s
        "first-contentful-paint": ["warn", { maxNumericValue: 1800 }],
        // Speed Index < 3.4s
        "speed-index": ["warn", { maxNumericValue: 3400 }],
        // Time to Interactive < 3.8s
        "interactive": ["warn", { maxNumericValue: 3800 }],

        // ── Resource budgets ──────────────────────────────────────────
        // Total JS < 500 KB (uncompressed)
        "total-byte-weight": ["warn", { maxNumericValue: 500_000 }],
        // No unused JS > 20% ratio warning
        "unused-javascript": ["warn", { maxLength: 1 }],

        // ── Accessibility must-haves ──────────────────────────────────
        // color-contrast: .caption fixed (opacity→explicit color). Other elements still under
        // audit. Keeping as warn until all contrast issues are resolved across dark/light modes.
        "color-contrast": ["warn", { minScore: 1 }],
        // label-content-name-mismatch: Capabilities buttons updated from "Show more"/"Show less"
        // to "Expand {title}"/"Collapse {title}" — matches visible content context.
        "label-content-name-mismatch": ["warn", { minScore: 0.9 }],
        // offscreen-images: lazy-loading now enforced on all below-fold images (awards, logos,
        // success story cards, testimonial logos, use-case icons, pricing checks, footer).
        "offscreen-images": ["warn", { maxLength: 5 }],
        "document-title": ["error", { minScore: 1 }],
        "html-has-lang": ["error", { minScore: 1 }],
        "image-alt": ["error", { minScore: 1 }],
        "link-name": ["error", { minScore: 1 }],
        "meta-description": ["error", { minScore: 1 }],
        // heading-order: some heading order issues remain — tracked as warn
        "heading-order": ["warn", { minScore: 0.9 }],

        // ── SEO fundamentals ─────────────────────────────────────────
        "canonical": ["warn", { minScore: 1 }],
        "robots-txt": ["warn", { minScore: 1 }],
        // Preview deployments have noindex by default — always fails on previews
        "is-crawlable": "off",

        // ── Security / best practices ─────────────────────────────────
        "is-on-https": ["error", { minScore: 1 }],
        "csp-xss": "off", // Managed via Next.js headers config

        // ── Third-party controlled — cannot fix these ────────────────
        "third-party-cookies": "off",

        // ── Build configuration choices, not bugs ────────────────────
        "valid-source-maps": "off",

        // ── Informational insights — too noisy as errors ─────────────
        "forced-reflow-insight": "off",
        "image-delivery-insight": "off",
        "legacy-javascript-insight": "off",
        "network-dependency-tree-insight": "off",
        "lcp-discovery-insight": "off",
        "inspector-issues": "off",

        // ── Fixed issues (previously warned, now tightened) ───────────
        // uses-responsive-images: next/image is used throughout; unoptimized is only set
        // on external badges (badges.oneleet.com). Keeping as warn for edge cases.
        "uses-responsive-images": ["warn", { maxLength: 10 }],
        // uses-rel-preconnect: preconnect hints added for GTM, GA4, HubSpot, Plausible.
        "uses-rel-preconnect": ["warn", { maxLength: 4 }],
        // bf-cache: Plausible moved to lazyOnload strategy. GTM still afterInteractive
        // as it requires early load for accurate tracking.
        "bf-cache": ["warn", { minScore: 1 }],
        // ── Console errors from third-party scripts (GTM, HubSpot) ───────────
        "errors-in-console": ["warn", { minScore: 1 }],

        // ── May not detect libraries in modern bundled code ──────────
        "no-vulnerable-libraries": ["warn", { minScore: 1 }],
      },
    },
    collect: {
      numberOfRuns: 3,
      settings: {
        throttlingMethod: "simulate",
        // Desktop-like viewport (the site targets enterprise/B2B)
        screenEmulation: {
          mobile: false,
          width: 1350,
          height: 940,
          deviceScaleFactor: 1,
          disabled: false,
        },
        formFactor: "desktop",
        // Only inject the bypass header when the secret is actually set.
        // Sending an empty header causes CORS preflight failures on third-party
        // requests (GTM, GA4) that land in the Best Practices score.
        ...(process.env.VERCEL_AUTOMATION_BYPASS_SECRET && {
          extraHeaders: {
            "x-vercel-protection-bypass": process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
          },
        }),
      },
    },
  },
};
