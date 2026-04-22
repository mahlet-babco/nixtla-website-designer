# TODO Tasks Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Convert all JS/JSX to TypeScript, fix docs links, and add comprehensive test coverage.

**Architecture:** Batch-rename JS→TS/TSX files, add types incrementally, update navigation links to external docs site, add security/component/parameterized tests.

**Tech Stack:** Next.js 16, TypeScript, Vitest, Playwright, TailwindCSS v4

---

## Task 1: Convert utility/config JS files to TypeScript

**Files to rename (no JSX → `.ts`):**
- `src/app/robots.js` → `src/app/robots.ts`
- `src/app/sitemap.js` → `src/app/sitemap.ts`
- `src/app/api/status/route.js` → `src/app/api/status/route.ts`
- `src/components/BlogCharts/config/chartDefaults.js` → `.ts`
- `src/components/BlogCharts/config/anomaliesIcons.js` → `.ts` (check if JSX)
- `src/components/BlogCharts/utils/chartAnomalyRenderer.js` → `.ts`
- `src/components/BlogCharts/utils/chartAxis.js` → `.ts`
- `src/components/BlogCharts/utils/chartColor.js` → `.ts`
- `src/components/BlogCharts/utils/chartDataProcessor.js` → `.ts`
- `src/components/BlogCharts/utils/chartDomainCalculator.js` → `.ts`
- `src/components/BlogCharts/utils/chartName.js` → `.ts`
- `src/components/BlogCharts/utils/chartSeriesOrganizer.js` → `.ts`
- `src/components/BlogCharts/utils/chartThreshold.js` → `.ts`
- `src/components/BlogCharts/utils/filterDataForActiveSeries.js` → `.ts`
- `src/components/ecosystem/jobData.js` → `.ts`
- `src/components/ecosystem/oss_users.js` → `.ts`
- `src/components/ecosystem/useEcosystemLayout.js` → `.ts` (or `.tsx` if hooks return JSX)
- `src/components/success-stories/data.js` → `.ts`
- `src/components/GenAI/data/ai-platform-features.js` → `.ts`
- `src/components/sales/ModelsSection/models.js` → `.ts`
- `src/components/sales/features/index.js` → `.ts`
- `src/components/marketing/index.js` → `.ts`
- `src/components/GenAI/visuals/index.js` → `.ts` (or `.tsx` if re-exports JSX)

**Step 1: Rename all non-JSX files from .js to .ts**

For each file: `git mv src/path/file.js src/path/file.ts`

**Step 2: Add types to robots.ts**

```typescript
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  // ... existing logic, types inferred
}
```

**Step 3: Add types to sitemap.ts**

```typescript
import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // ... existing logic
}
```

**Step 4: Add types to route.ts**

```typescript
import { NextResponse } from "next/server";

export async function GET(): Promise<NextResponse> {
  // ... existing logic
}
```

**Step 5: Add types to data/config files**

Add interfaces for chart configs, story data, job data etc. where TypeScript cannot infer.

**Step 6: Run verification**

```bash
bun run dev  # verify no errors
bun run build  # verify build passes
```

**Step 7: Commit**

```bash
git add -A && git commit -m "refactor: convert utility/config JS files to TypeScript"
```

---

## Task 2: Convert component JS files with JSX to TSX (home, layout, blog, ecosystem)

**Files to rename (.js/.jsx → `.tsx`):**

**home/ (7 files):**
- `src/components/home/Awards.js` → `.tsx`
- `src/components/home/Header.js` → `.tsx`
- `src/components/home/Header2.js` → `.tsx`
- `src/components/home/Logos.js` → `.tsx`
- `src/components/home/Pricing.js` → `.tsx`
- `src/components/home/Stats.js` → `.tsx`
- `src/components/home/SuccessStories.js` → `.tsx`

**layout/navigationMenu/ (5 files):**
- `src/components/layout/navigationMenu/listItem.js` → `.tsx`
- `src/components/layout/navigationMenu/navigationMenu.js` → `.tsx`
- `src/components/layout/navigationMenu/platform/platform.js` → `.tsx`
- `src/components/layout/navigationMenu/resources/resources.js` → `.tsx`
- `src/components/layout/navigationMenu/useCases/useCases.js` → `.tsx`
- `src/components/layout/navigationMenu/developers/developers.js` → `.tsx`

**blog/ (2 files):**
- `src/components/blog/TableOfContents.js` → `.tsx`
- `src/components/blog/BlogList.js` → `.tsx`

**ecosystem/ (8 files):**
- `src/components/ecosystem/EcosystemCompanies.js` → `.tsx`
- `src/components/ecosystem/EcosystemFlow.js` → `.tsx`
- `src/components/ecosystem/EcosystemHero.js` → `.tsx`
- `src/components/ecosystem/FeaturedJobSlider.js` → `.tsx`
- `src/components/ecosystem/education-resources/Card.js` → `.tsx`
- `src/components/ecosystem/education-resources/EducationResources.js` → `.tsx`
- `src/components/ecosystem/education-resources/index.js` → `.tsx` (or `.ts` if just re-exports)
- `src/components/ecosystem/nodes/NixtlaNode.jsx` → `.tsx`
- `src/components/ecosystem/nodes/OrganizationNode.jsx` → `.tsx`

**laurel-wreath-award/ (1 file):**
- `src/components/laurel-wreath-award/AwardBadge.js` → `.tsx`

**company/ (2 files):**
- `src/components/company/g2/G2Stars.js` → `.tsx`
- `src/components/company/CompanyG2DeploymentOptions.jsx` → `.tsx`

**Step 1: Rename all files**

```bash
git mv src/components/home/Awards.js src/components/home/Awards.tsx
# ... repeat for all files
```

**Step 2: Add prop types to each component**

For components receiving props, add interfaces. Example for `ListItem`:

```tsx
interface ListItemProps {
  title?: string;
  children: React.ReactNode;
  href: string;
  [key: string]: unknown;
}

export default function ListItem({ title, children, href, ...props }: ListItemProps) {
```

For `CarouselRow` in Logos:
```tsx
interface LogoItem {
  src: string;
  alt: string;
  height: number;
  successStory: boolean;
}

const CarouselRow = ({ logos, direction = "left" }: { logos: LogoItem[]; direction?: "left" | "right" }) => {
```

**Step 3: Run verification**

```bash
bun run dev && bun run build
```

**Step 4: Commit**

```bash
git add -A && git commit -m "refactor: convert home/layout/blog/ecosystem components to TypeScript"
```

---

## Task 3: Convert remaining component JS/JSX files to TSX

**sales/ (9 files):**
- `src/components/sales/AnimatedText.js` → `.tsx`
- `src/components/sales/Capabilities.js` → `.tsx`
- `src/components/sales/ChatInput.js` → `.tsx`
- `src/components/sales/ComplianceSection.js` → `.tsx`
- `src/components/sales/DemoVideo.js` → `.tsx`
- `src/components/sales/EnterpriseEngine.js` → `.tsx`
- `src/components/sales/SalesHero.js` → `.tsx`
- `src/components/sales/ModelsSection/index.js` → `.tsx`
- `src/components/sales/features/CustomerTestimonials.js` → `.tsx`
- `src/components/sales/features/DeploymentOptions.js` → `.tsx`
- `src/components/sales/features/TrustAndSecurity.js` → `.tsx`
- `src/components/sales/features/UseCases.js` → `.tsx`

**success-stories/ (8+10 files):**
- `src/components/success-stories/About.js` → `.tsx`
- `src/components/success-stories/BusinessOutcomes.js` → `.tsx`
- `src/components/success-stories/Card.js` → `.tsx`
- `src/components/success-stories/Header.js` → `.tsx`
- `src/components/success-stories/ImplementationTimeline.js` → `.tsx`
- `src/components/success-stories/Metrics.js` → `.tsx`
- `src/components/success-stories/Testimonial.js` → `.tsx`
- `src/components/success-stories/stories/bullish.js` → `.tsx`
- `src/components/success-stories/stories/darnytsia.js` → `.tsx`
- `src/components/success-stories/stories/eversana.js` → `.tsx`
- `src/components/success-stories/stories/gridstor.js` → `.tsx`
- `src/components/success-stories/stories/intergrid.js` → `.tsx`
- `src/components/success-stories/stories/lyft.js` → `.tsx`
- `src/components/success-stories/stories/microsoft.js` → `.tsx`
- `src/components/success-stories/stories/oizom.js` → `.tsx`
- `src/components/success-stories/stories/redrink.js` → `.tsx`
- `src/components/success-stories/stories/tradesmith.js` → `.tsx`

**BlogCharts/ (8 files with JSX):**
- `src/components/BlogCharts/BlogPostCharts.js` → `.tsx`
- `src/components/BlogCharts/charts/AreaChart.js` → `.tsx`
- `src/components/BlogCharts/charts/AreaGradientChart.js` → `.tsx`
- `src/components/BlogCharts/charts/HorizontalBarChart.js` → `.tsx`
- `src/components/BlogCharts/charts/LineChart.js` → `.tsx`
- `src/components/BlogCharts/charts/MultipleCharts.js` → `.tsx`
- `src/components/BlogCharts/charts/Threshold.js` → `.tsx`
- `src/components/BlogCharts/charts/VerticalBarChart.js` → `.tsx`
- `src/components/BlogCharts/config/CustomLegend.js` → `.tsx`
- `src/components/BlogCharts/config/CustomTooltip.js` → `.tsx`
- `src/components/BlogCharts/config/CustomYAxisTick.js` → `.tsx`
- `src/components/BlogCharts/hooks/useBlogPostCharts.js` → `.ts` (or `.tsx` if JSX)

**GenAI/ (4 files):**
- `src/components/GenAI/icons/FeatureIcons.jsx` → `.tsx`
- `src/components/GenAI/visuals/FeatureOneVisual.jsx` → `.tsx`
- `src/components/GenAI/visuals/FeatureTwoVisual.jsx` → `.tsx`
- `src/components/GenAI/visuals/FeatureThreeVisual.jsx` → `.tsx`

**ai-elements/ (10 files):**
- All `.jsx` files in `src/components/ai-elements/` → `.tsx`

**ambassadors/ (4 files):**
- All `.jsx` files in `src/components/ambassadors/` → `.tsx`

**marketing/ (1 file):**
- `src/components/marketing/NixtlaTerminal.jsx` → `.tsx`

**app/ (1 file):**
- `src/components/app/ChatbotDemoAutoplay.js` → `.tsx`

**Step 1: Rename all files**
**Step 2: Add prop types where needed**
**Step 3: Run verification:** `bun run dev && bun run build`
**Step 4: Commit**

```bash
git add -A && git commit -m "refactor: convert remaining components to TypeScript"
```

---

## Task 4: Convert page JS files to TSX

**Files:**
- `src/app/ambassadors/page.js` → `.tsx`
- `src/app/blog/page.js` → `.tsx`
- `src/app/blog/[slug]/page.js` → `.tsx`
- `src/app/blog/[slug]/BlogPostClient.js` → `.tsx`
- `src/app/book-a-call/page.js` → `.tsx`
- `src/app/book-a-call/Client.js` → `.tsx`
- `src/app/company/page.js` → `.tsx`
- `src/app/ecosystem/page.js` → `.tsx`
- `src/app/genai/page.jsx` → `.tsx`
- `src/app/genai/FeaturesSection.jsx` → `.tsx`
- `src/app/genai-waitlist/page.js` → `.tsx`
- `src/app/genai-waitlist/WaitListClient.js` → `.tsx`
- `src/app/industries/page.js` → `.tsx`
- `src/app/industries/energy/page.js` → `.tsx`
- `src/app/industries/energy/EnergyClient.js` → `.tsx`
- `src/app/industries/financial-markets/page.js` → `.tsx`
- `src/app/industries/financial-markets/FinancialMarketClient.js` → `.tsx`
- `src/app/industries/supply-chain/page.js` → `.tsx`
- `src/app/industries/supply-chain/SupplyChainClient.js` → `.tsx`
- `src/app/success-stories/page.js` → `.tsx`
- `src/app/success-stories/[slug]/page.js` → `.tsx`
- `src/app/timegpt-2-waitlist/page.js` → `.tsx`
- `src/app/timegpt-2-waitlist/WaitListClient.js` → `.tsx`
- `src/app/app/demo/page.js` → `.tsx`

**Step 1: Rename all files**
**Step 2: Add proper Next.js types (Metadata, PageProps)**

For pages with `generateMetadata` or `params`:
```tsx
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
```

**Step 3: Run verification:** `bun run dev && bun run build`
**Step 4: Commit**

```bash
git add -A && git commit -m "refactor: convert all page JS files to TypeScript"
```

---

## Task 5: Convert UI component JSX files to TSX

**Files (29 files):**
- All `.jsx` files in `src/components/ui/` → `.tsx`
  - `accordion.jsx`, `avatar.jsx`, `badge.jsx`, `breadcrumb.jsx`, `button.jsx`, `button-group.jsx`, `carousel.jsx`, `collapsible.jsx`, `command.jsx`, `custom-sheet.jsx`, `dialog.jsx`, `dot-pattern.jsx`, `dropdown-menu.jsx`, `hero-video-dialog.jsx`, `hover-card.jsx`, `input.jsx`, `input-group.jsx`, `marquee.jsx`, `navigation-menu.jsx`, `scroll-area.jsx`, `select.jsx`, `separator.jsx`, `sheet.jsx`, `sidebar.jsx`, `skeleton.jsx`, `snippet/index.jsx`, `tabs.jsx`, `terminal_magic.jsx`, `textarea.jsx`, `tooltip.jsx`

**Step 1: Rename all files**

These are mostly shadcn/ui components. They already use `React.forwardRef` and have reasonable typing. Add explicit prop types where needed.

**Step 2: Run verification:** `bun run dev && bun run build`
**Step 3: Commit**

```bash
git add -A && git commit -m "refactor: convert UI components from JSX to TSX"
```

---

## Task 6: Convert useBlogPost.js to TypeScript

**Files:**
- `src/hooks/useBlogPost.js` → `src/hooks/useBlogPost.tsx` (returns JSX)

**Step 1: Rename**

```bash
git mv src/hooks/useBlogPost.js src/hooks/useBlogPost.tsx
```

**Step 2: Add types**

```tsx
interface ArticleData {
  content: string;
  publication_date: string;
  charts?: Record<string, ChartConfig>;
  chartMultiples?: Record<string, ChartMultipleConfig>;
  [key: string]: unknown;
}

interface ChartConfig {
  series?: Array<{ type?: string; horizontal?: boolean; name?: string; column?: string; displayName?: string; color?: string }>;
  [key: string]: unknown;
}

interface ChartMultipleConfig {
  charts?: ChartConfig[];
  columns?: number;
  xAxis?: unknown;
  yAxis?: unknown;
  title?: string;
  data?: unknown;
  legendConfig?: {
    displaySeries?: Array<string | { id?: string; name: string; displayName?: string; color?: string }>;
  };
}

const useBlogPost = (articleData: ArticleData | null) => {
```

**Step 3: Update vitest.config.ts** — change coverage exclude from `src/hooks/useBlogPost.js` to `src/hooks/useBlogPost.tsx`

**Step 4: Run verification:** `bun run dev && bun run build`
**Step 5: Commit**

```bash
git add -A && git commit -m "refactor: convert useBlogPost to TypeScript"
```

---

## Task 7: Update vitest config and verify full TS conversion

**Step 1: Update vitest.config.ts**

Remove or simplify the `jsAsJsx()` plugin since all files are now TypeScript. If there are still edge cases, keep it but scope it down.

**Step 2: Run full test suite**

```bash
cd /Users/eduardo/Documents/Projects/nixtla/web && bun run build
cd /Users/eduardo/Documents/Projects/nixtla/web && bunx vitest run
```

**Step 3: Fix any remaining type errors**

**Step 4: Commit**

```bash
git add -A && git commit -m "refactor: finalize TS conversion, update vitest config"
```

---

## Task 8: Fix docs navigation links

**Files to modify:**
- `src/components/layout/navigationMenu/developers/developers.tsx` (after TS conversion)
- `src/components/Navbar.tsx`
- `src/components/Footer.tsx`

**Step 1: Update developers menu links**

In `developers.tsx`, change:
```tsx
// OLD
href: "/documentation/timegpt/forecasting/timegpt_2_family",
href: "/documentation/timegpt/api-reference/validate-api-key",
href: "/documentation/timegpt/use_cases/forecasting_web_traffic",

// NEW
href: "https://nixtla.io/docs/timegpt/forecasting/timegpt_2_family",
href: "https://nixtla.io/docs/timegpt/api-reference/validate-api-key",
href: "https://nixtla.io/docs/timegpt/use_cases/forecasting_web_traffic",
```

**Step 2: Update Navbar routes**

In `Navbar.tsx`, change:
```tsx
// OLD
{ href: "/documentation/timegpt", label: "Developers" },

// NEW
{ href: "https://nixtla.io/docs/timegpt", label: "Developers" },
```

**Step 3: Update Footer links**

In `Footer.tsx`, change:
```tsx
// OLD
{ label: "Developers", href: "/documentation/timegpt" },
{ label: "Terms of Service", href: "/documentation/timegpt/about/terms-and-conditions" },
{ label: "Privacy Policy", href: "/documentation/timegpt/about/privacy-notice" },

// NEW
{ label: "Developers", href: "https://nixtla.io/docs/timegpt" },
{ label: "Terms of Service", href: "https://nixtla.io/docs/timegpt/about/terms-and-conditions" },
{ label: "Privacy Policy", href: "https://nixtla.io/docs/timegpt/about/privacy-notice" },
```

**Step 4: Update link tests**

Update `src/__tests__/lib/links.test.ts` if it tests these link values. Also check `src/lib/links.ts`.

**Step 5: Run verification:** `bun run dev && bun run build`
**Step 6: Commit**

```bash
git add -A && git commit -m "fix: update docs links to point to nixtla.io/docs"
```

---

## Task 9: Add security tests (CSRF, XSS, injection)

**File to create:** `src/__tests__/security/xss-injection.test.ts`

**Step 1: Write XSS/injection tests**

```typescript
import { describe, it, expect } from "vitest";

describe("XSS and injection protection", () => {
  describe("API status endpoint", () => {
    it("returns valid JSON regardless of query params", async () => {
      const { GET } = await import("@/app/api/status/route");
      const response = await GET();
      const data = await response.json();
      expect(data).toBeDefined();
      expect(response.headers.get("content-type")).toContain("application/json");
    });
  });

  describe("input sanitization", () => {
    it("slugify strips HTML tags", async () => {
      const { slugify } = await import("@/utils/slugify");
      const result = slugify("<script>alert('xss')</script>");
      expect(result).not.toContain("<");
      expect(result).not.toContain(">");
      expect(result).not.toContain("script");
    });

    it("slugify handles event handler injection", async () => {
      const { slugify } = await import("@/utils/slugify");
      const result = slugify('onerror="alert(1)"');
      expect(result).not.toContain("=");
      expect(result).not.toContain('"');
    });
  });
});
```

**Step 2: Write e2e security tests**

**File:** `e2e/security/xss.spec.ts`

```typescript
import { test, expect } from "../fixtures/base";

test.describe("XSS protection", () => {
  test("blog slug with script tag returns 404", async ({ page }) => {
    const response = await page.goto(
      "/blog/<script>alert('xss')</script>",
      { waitUntil: "domcontentloaded" }
    );
    const status = response?.status() ?? 0;
    expect(status === 404 || status === 400).toBeTruthy();
  });

  test("success story slug with injection is safe", async ({ page }) => {
    const response = await page.goto(
      "/success-stories/'; DROP TABLE users;--",
      { waitUntil: "domcontentloaded" }
    );
    const status = response?.status() ?? 0;
    expect(status).toBeLessThan(500);
  });
});
```

**Step 3: Run tests**

```bash
bunx vitest run src/__tests__/security/
```

**Step 4: Commit**

```bash
git add -A && git commit -m "test: add security tests for XSS, injection"
```

---

## Task 10: Improve dashboard auth tests

**File to modify:** `e2e/auth/dashboard.spec.ts`

**Step 1: Add parameterized auth tests for all dashboard routes**

```typescript
test.describe("dashboard auth protection", () => {
  for (const route of DASHBOARD_ROUTES) {
    test(`${route} shows auth gate when unauthenticated`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });

      // Verify auth gate overlay is visible
      const overlay = page.locator(".fixed.inset-0.z-50.bg-background");
      await expect(overlay.first()).toBeVisible();

      // Verify login form elements
      const loginButton = page.getByRole("button", { name: /sign in|log in|login/i });
      await expect(loginButton).toBeVisible();
    });
  }
});
```

**Step 2: Run tests**

```bash
bunx playwright test e2e/auth/dashboard.spec.ts
```

**Step 3: Commit**

```bash
git add -A && git commit -m "test: improve dashboard auth tests with actual auth logic checks"
```

---

## Task 11: Add component test coverage

**Files to create:**
- `src/__tests__/components/stats.test.tsx`
- `src/__tests__/components/pricing.test.tsx`
- `src/__tests__/components/section-header.test.tsx`
- `src/__tests__/components/footer.test.tsx`
- `src/__tests__/components/navbar.test.tsx`

**Step 1: Write Stats component test**

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Stats from "@/components/home/Stats";

describe("Stats", () => {
  it("renders three statistics", () => {
    render(<Stats />);
    expect(screen.getByText("50 %")).toBeDefined();
    expect(screen.getByText("200 %")).toBeDefined();
    expect(screen.getByText("85 %")).toBeDefined();
  });

  it("renders descriptions", () => {
    render(<Stats />);
    expect(screen.getByText("Increase in Accuracy")).toBeDefined();
    expect(screen.getByText("Increase in efficiency")).toBeDefined();
    expect(screen.getByText("Gains in Time to value")).toBeDefined();
  });
});
```

**Step 2: Write Pricing component test**

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Pricing from "@/components/home/Pricing";

describe("Pricing", () => {
  it("renders Free and Enterprise tiers", () => {
    render(<Pricing />);
    expect(screen.getByText("Free")).toBeDefined();
    expect(screen.getByText("Enterprise")).toBeDefined();
  });

  it("renders free features list", () => {
    render(<Pricing />);
    expect(screen.getByText("StatsForecast")).toBeDefined();
    expect(screen.getByText("NeuralForecast")).toBeDefined();
  });

  it("renders CTA buttons", () => {
    render(<Pricing />);
    expect(screen.getByText("View on Github")).toBeDefined();
    expect(screen.getByText("Book a Call")).toBeDefined();
  });
});
```

**Step 3: Write SectionHeader test**

Read the SectionHeader component first, then write test.

**Step 4: Run tests**

```bash
bunx vitest run src/__tests__/components/stats.test.tsx
bunx vitest run src/__tests__/components/pricing.test.tsx
```

**Step 5: Commit**

```bash
git add -A && git commit -m "test: add component test coverage for homepage sections"
```

---

## Task 12: Replace waitForTimeout with deterministic waits

**Files to modify:** `e2e/global/homepage-features.spec.ts`

**Step 1: Fix waitlist sheet close test (line 50)**

```typescript
// OLD
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
const sheet = page.locator("[role='dialog'][data-state='open']");
await expect(sheet).toHaveCount(0, { timeout: 5_000 });

// NEW
await page.keyboard.press("Escape");
const sheet = page.locator("[role='dialog'][data-state='open']");
await expect(sheet).toHaveCount(0, { timeout: 5_000 });
```

**Step 2: Fix mobile menu test (line 117)**

```typescript
// OLD
const hamburger = page.getByLabel(/open menu/i);
await hamburger.click();
await page.waitForTimeout(400);
const companyLink = page.locator("a[href='/company']");
await expect(companyLink.last()).toBeVisible();

// NEW
const hamburger = page.getByLabel(/open menu/i);
await hamburger.click();
const companyLink = page.locator("a[href='/company']");
await expect(companyLink.last()).toBeVisible({ timeout: 5_000 });
```

**Step 3: Run e2e tests**

```bash
bunx playwright test e2e/global/homepage-features.spec.ts
```

**Step 4: Commit**

```bash
git add -A && git commit -m "test: replace waitForTimeout with deterministic waits"
```

---

## Task 13: Add parameterized route tests

**File to modify:** `e2e/pages/success-stories.spec.ts` (already has parameterized tests)
**File to create:** `e2e/pages/doc-libraries.spec.ts`

**Step 1: Verify success stories test already covers all slugs**

The existing test in `success-stories.spec.ts` already tests all 13 slugs via `Promise.all`. Verify this is working.

**Step 2: Add documentation library parameterized tests**

```typescript
import { test, expect } from "../fixtures/base";

const DOC_LIBRARIES = [
  "timegpt",
  "statsforecast",
  "mlforecast",
  "neuralforecast",
  "hierarchicalforecast",
  "coreforecast",
  "datasetsforecast",
  "utilsforecast",
] as const;

test("all documentation libraries load", async ({ request }) => {
  test.setTimeout(120_000);

  const responses = await Promise.all(
    DOC_LIBRARIES.map(async (lib) => {
      const res = await request.get(`/documentation/${lib}`);
      return { lib, status: res.status() };
    })
  );

  for (const { lib, status } of responses) {
    expect
      .soft(status, `${lib} returned ${status}`)
      .toBeLessThan(500);
  }
});
```

**Step 3: Enhance dashboard route parameterized tests**

Already handled in Task 10.

**Step 4: Run tests**

```bash
bunx playwright test e2e/pages/doc-libraries.spec.ts
bunx playwright test e2e/pages/success-stories.spec.ts
```

**Step 5: Commit**

```bash
git add -A && git commit -m "test: add parameterized route tests for doc libraries"
```

---

## Task 14: Final verification and TODO.md update

**Step 1: Run full test suite**

```bash
bun run build
bunx vitest run
bunx playwright test
```

**Step 2: Update TODO.md** — Mark all tasks as complete, add commit summary.

**Step 3: Update architecture.md** if the TS conversion changed any architecture.

**Step 4: Final commit**

```bash
git add -A && git commit -m "chore: mark all TODO tasks complete, update docs"
```
