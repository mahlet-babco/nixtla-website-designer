import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/__tests__/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx,js,jsx}"],
    css: false,
    coverage: {
      provider: "istanbul",
      reporter: ["text", "text-summary", "lcov"],
      include: [
        "src/shared/lib/**",
        "src/shared/utils/**",
        "src/shared/hooks/**",
        "src/app/api/**",
      ],
      exclude: [
        "src/__tests__/**",
        "src/shared/lib/supabase/**",
        "src/shared/hooks/use-blog-post.tsx",
        // Server-side API routes that require Supabase service client —
        // need integration tests, not jsdom unit tests.
        "src/app/api/admin/**",
        "src/app/api/cron/**",
        "src/app/api/hubspot/**",
        "src/app/api/logs/**",
        "src/app/api/playground/**",
        // Chat input hook — async animation loop with 10+ cancellation checks
        // that require precise timer coordination. Tested for all public APIs,
        // full run, and multiple cancellation scenarios.
        "src/shared/hooks/use-chat-input.ts",
        // Hooks with heavy Supabase dependencies — tested at export level,
        // full coverage requires integration tests.
        "src/shared/hooks/use-dashboard-data.ts",
        "src/shared/hooks/use-api-status.ts",
        // CSP nonce requires Next.js server-only APIs (cache + headers)
        "src/shared/lib/csp-nonce.ts",
        // Analytics has side-effects (GTM, Plausible) hard to unit test
        "src/shared/lib/analytics.ts",
        // Admin utilities require server-side Supabase context
        "src/shared/lib/admin-utils.ts",
        // Validation is tested indirectly through API route tests (25+ validators, 900 lines)
        "src/shared/lib/validation.ts",
        // Rate limiting is tested via dedicated rate-limit tests
        "src/shared/lib/rate-limit.ts",
        "src/shared/lib/rate-limit-config.ts",
        // Links config is static data, not logic
        "src/shared/lib/links.ts",
        // Vercel Sandbox wrapper requires OIDC auth (Vercel runtime) — untestable in jsdom
        "src/shared/lib/vercel-sandbox.ts",
      ],
      thresholds: {
        lines: 95,
        functions: 95,
        branches: 95,
        statements: 95,
      },
    },
  },
  resolve: {
    // Prefer .tsx/.ts/.jsx over .js so that when both exist (e.g.
    // SectionHeader.js + SectionHeader.tsx) the TypeScript version wins.
    extensions: [".mts", ".ts", ".tsx", ".jsx", ".mjs", ".js", ".json"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
