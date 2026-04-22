/** @type {import('@lhci/utils/src/types').LhrConfig} */
module.exports = {
  ci: {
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
        // No bypass header — testing real production without authentication overhead
      },
    },
    assert: {
      preset: "lighthouse:no-pwa",
      assertions: {
        // ── Core score thresholds (strict — production must hit 0.9+) ───────
        "categories:performance":    ["error", { minScore: 0.9 }],
        "categories:accessibility":  ["error", { minScore: 0.9 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "categories:seo":            ["error", { minScore: 0.9 }],

        // ── Core Web Vitals ───────────────────────────────────────────────
        "largest-contentful-paint": ["warn", { maxNumericValue: 2500 }],
        "total-blocking-time":      ["warn", { maxNumericValue: 200 }],
        "cumulative-layout-shift":  ["warn", { maxNumericValue: 0.1 }],
        "first-contentful-paint":   ["warn", { maxNumericValue: 1800 }],
        "speed-index":              ["warn", { maxNumericValue: 3400 }],
        "interactive":              ["warn", { maxNumericValue: 3800 }],

        // ── Resource budgets ──────────────────────────────────────────────
        // CDN/third-party cache TTL is not in our control
        "uses-long-cache-ttl":   ["warn", { maxLength: 10 }],
        "unused-javascript":     ["warn", { maxLength: 1 }],

        // ── Accessibility must-haves ──────────────────────────────────────
        "color-contrast":                ["warn", { minScore: 1 }],
        "document-title":                ["error", { minScore: 1 }],
        "html-has-lang":                 ["error", { minScore: 1 }],
        "image-alt":                     ["error", { minScore: 1 }],
        "link-name":                     ["error", { minScore: 1 }],
        "meta-description":              ["error", { minScore: 1 }],
        "label-content-name-mismatch":   ["warn", { minScore: 1 }],
        "heading-order":                 ["warn", { minScore: 0.9 }],

        // ── SEO fundamentals ─────────────────────────────────────────────
        "canonical":    ["warn", { minScore: 1 }],
        "robots-txt":   ["warn", { minScore: 1 }],
        // Production is crawlable — enforce it
        "is-crawlable": ["error", { minScore: 1 }],

        // ── Security / best practices ─────────────────────────────────────
        "is-on-https": ["error", { minScore: 1 }],
        "csp-xss":     "off", // Managed via Next.js headers config

        // ── Third-party controlled — cannot fix these ─────────────────────
        "third-party-cookies": "off",

        // ── Build configuration choices, not bugs ─────────────────────────
        "valid-source-maps": "off",

        // ── Informational insights — too noisy as errors ──────────────────
        "forced-reflow-insight":           "off",
        "image-delivery-insight":          "off",
        "legacy-javascript-insight":       "off",
        "network-dependency-tree-insight": "off",
        "lcp-discovery-insight":           "off",
        "inspector-issues":                "off",

        // ── Offscreen / responsive images ─────────────────────────────────
        "offscreen-images":        ["warn", { maxLength: 10 }],
        "uses-responsive-images":  ["warn", { maxLength: 5 }],

        // ── BF-Cache may be blocked by third-party headers ────────────────
        "bf-cache":                 ["warn", { minScore: 1 }],

        // ── Console errors from third-party scripts ───────────────────────
        "errors-in-console":        ["warn", { minScore: 1 }],

        // ── Preconnect hints for third-party domains ──────────────────────
        "uses-rel-preconnect":      ["warn", { maxLength: 4 }],

        // ── Library vulnerability scanning ────────────────────────────────
        "no-vulnerable-libraries":  ["warn", { minScore: 1 }],
      },
    },
    upload: {
      target: "filesystem",
      outputDir: ".lighthouseci-production",
    },
  },
};
