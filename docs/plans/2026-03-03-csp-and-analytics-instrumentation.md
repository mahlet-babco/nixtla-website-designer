# CSP Fixes + Full Analytics Instrumentation — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix CSP violations blocking GA4, HubSpot iframes, and blob workers; then instrument every route, error, 404, and interactive element with GA4 + Plausible tracking via `data-track-*` attributes and a global click listener.

**Architecture:** A single `GlobalClickTracker` component mounts one document-level `click` listener that reads `data-track-event` and `data-track-*` attributes from the target element (or its closest ancestor). This fires `track()` which fans out to GTM/GA4, Plausible, and Supabase logs. Error and 404 pages track via `useEffect`. The CSP string in `next.config.mjs` is fixed first to unblock everything.

**Tech Stack:** Next.js 15 App Router, TypeScript, `src/lib/analytics.ts` (`track()`), Vitest + Testing Library

---

## Task 1: Write CSP regression tests (TDD — write failing tests first)

**Files:**
- Create: `src/__tests__/security/csp-headers.test.ts`

**Step 1: Write the failing tests**

```ts
import fs from "fs";
import path from "path";

describe("Content Security Policy", () => {
  let csp: string;

  beforeAll(() => {
    const config = fs.readFileSync(
      path.join(process.cwd(), "next.config.mjs"),
      "utf-8"
    );
    // The CSP value is a quoted string on one line in the headers() function
    const match = config.match(/key: "Content-Security-Policy",\s+value:\s+"([^"]+)"/s);
    expect(match).toBeTruthy();
    csp = match![1];
  });

  describe("connect-src", () => {
    const required = [
      "https://analytics.google.com",
      "https://www.google-analytics.com",
      "https://plausible.io",
      "https://api.hubapi.com",
      "https://*.supabase.co",
      "https://o4510868708392960.ingest.us.sentry.io",
    ];

    test.each(required)("connect-src includes %s", (domain) => {
      const m = csp.match(/connect-src ([^;]+)/);
      expect(m?.[1]).toContain(domain);
    });
  });

  describe("script-src", () => {
    const required = [
      "https://plausible.io",
      "https://*.googletagmanager.com",
      "https://js.hsforms.net",
    ];

    test.each(required)("script-src includes %s", (domain) => {
      const m = csp.match(/script-src ([^;]+)/);
      expect(m?.[1]).toContain(domain);
    });
  });

  describe("frame-src", () => {
    const required = [
      "https://forms.hsforms.com",
      "https://js.hsforms.net",
    ];

    test.each(required)("frame-src includes %s", (domain) => {
      const m = csp.match(/frame-src ([^;]+)/);
      expect(m?.[1]).toContain(domain);
    });
  });

  it("has worker-src with blob:", () => {
    expect(csp).toMatch(/worker-src[^;]*blob:/);
  });
});
```

**Step 2: Run tests to confirm they fail**

```bash
bun test src/__tests__/security/csp-headers.test.ts
```

Expected: FAIL — `connect-src` missing GA4 domains, `frame-src` only has `'self'`, no `worker-src`.

---

## Task 2: Fix the CSP in next.config.mjs

**Files:**
- Modify: `next.config.mjs`

**Step 1: Replace the `Content-Security-Policy` value**

Open `next.config.mjs` at line 101-104 and replace the entire CSP `value:` string.

Current `connect-src` is missing GA4. Current `frame-src` is only `'self'`. No `worker-src` directive exists.

New value (replace the entire string on line 103):
```
"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://plausible.io https://*.googletagmanager.com https://o4510868708392960.ingest.us.sentry.io https://js.hsforms.net https://*.hsforms.net https://cdn.vercel-insights.com https://va.vercel-analytics.com; connect-src 'self' https://plausible.io https://api.hubapi.com https://api.nixtla.io https://api.exa.ai https://status.nixtla.io http://status.nixtla.io https://img.shields.io https://*.supabase.co https://o4510868708392960.ingest.us.sentry.io https://api.anthropic.com https://*.modal.com https://nixtla-blog.vercel.app https://cdn.vercel-insights.com https://va.vercel-analytics.com https://analytics.google.com https://www.google-analytics.com; img-src 'self' https://badges.oneleet.com https://nixtla-blog.vercel.app data: blob:; font-src 'self'; style-src 'self' 'unsafe-inline'; frame-src 'self' https://forms.hsforms.com https://js.hsforms.net; worker-src blob: 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://api.hubapi.com; upgrade-insecure-requests"
```

Key changes:
- `script-src`: added `https://*.hsforms.net` (covers portal-specific scripts like `https://js.hsforms.net/forms/embed/45906594.js`)
- `connect-src`: added `https://analytics.google.com` and `https://www.google-analytics.com`
- `frame-src`: changed from `'self'` → `'self' https://forms.hsforms.com https://js.hsforms.net`
- `worker-src blob: 'self'`: new directive (blob workers from Vercel/Next.js)

**Step 2: Run the CSP tests to confirm they pass**

```bash
bun test src/__tests__/security/csp-headers.test.ts
```

Expected: PASS — all directives verified.

**Step 3: Commit**

```bash
git add next.config.mjs src/__tests__/security/csp-headers.test.ts
git commit -m "fix: update CSP to allow GA4, HubSpot frames, and blob workers"
```

---

## Task 3: Write GlobalClickTracker tests (TDD)

**Files:**
- Create: `src/__tests__/components/global-click-tracker.test.tsx`

**Step 1: Write failing tests**

```tsx
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/react";
import { GlobalClickTracker } from "@/components/global-click-tracker";

// Mock analytics
vi.mock("@/lib/analytics", () => ({
  track: vi.fn(),
}));

import { track } from "@/lib/analytics";

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("GlobalClickTracker", () => {
  it("renders nothing", () => {
    const { container } = render(<GlobalClickTracker />);
    expect(container.firstChild).toBeNull();
  });

  it("calls track() when clicking an element with data-track-event", () => {
    render(<GlobalClickTracker />);
    const btn = document.createElement("button");
    btn.dataset.trackEvent = "cta_click";
    btn.dataset.trackLabel = "hero_cta";
    btn.dataset.trackSection = "hero";
    document.body.appendChild(btn);

    fireEvent.click(btn);

    expect(track).toHaveBeenCalledWith({
      event: "cta_click",
      properties: { label: "hero_cta", section: "hero" },
    });

    document.body.removeChild(btn);
  });

  it("does NOT call track() when clicking an element without data-track-event", () => {
    render(<GlobalClickTracker />);
    const btn = document.createElement("button");
    document.body.appendChild(btn);

    fireEvent.click(btn);

    expect(track).not.toHaveBeenCalled();

    document.body.removeChild(btn);
  });

  it("bubbles up to ancestor with data-track-event when child is clicked", () => {
    render(<GlobalClickTracker />);
    const parent = document.createElement("a");
    parent.dataset.trackEvent = "nav_link_clicked";
    parent.dataset.trackLabel = "pricing";
    const child = document.createElement("span");
    parent.appendChild(child);
    document.body.appendChild(parent);

    fireEvent.click(child);

    expect(track).toHaveBeenCalledWith({
      event: "nav_link_clicked",
      properties: { label: "pricing" },
    });

    document.body.removeChild(parent);
  });

  it("removes the event listener on unmount", () => {
    const spy = vi.spyOn(document, "removeEventListener");
    const { unmount } = render(<GlobalClickTracker />);
    unmount();
    expect(spy).toHaveBeenCalledWith("click", expect.any(Function));
    spy.mockRestore();
  });
});
```

**Step 2: Run tests to confirm they fail**

```bash
bun test src/__tests__/components/global-click-tracker.test.tsx
```

Expected: FAIL — `GlobalClickTracker` does not exist yet.

---

## Task 4: Create GlobalClickTracker component

**Files:**
- Create: `src/components/GlobalClickTracker.tsx`

**Step 1: Implement the component**

```tsx
"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";

export function GlobalClickTracker() {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element;
      const tracked = target.closest("[data-track-event]") as HTMLElement | null;
      if (!tracked) return;

      const event = tracked.dataset.trackEvent;
      if (!event) return;

      const properties: Record<string, string> = {};
      for (const [key, value] of Object.entries(tracked.dataset)) {
        if (key === "trackEvent") continue;
        if (key.startsWith("track")) {
          // camelCase trackLabel → label, trackSection → section
          const propKey =
            key.slice("track".length).charAt(0).toLowerCase() +
            key.slice("track".length + 1);
          properties[propKey] = value ?? "";
        }
      }

      track({ event, properties });
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
```

**Step 2: Run tests to confirm they pass**

```bash
bun test src/__tests__/components/global-click-tracker.test.tsx
```

Expected: PASS all 5 tests.

**Step 3: Add GlobalClickTracker to layout.tsx**

Open `src/app/layout.tsx`. It already imports `PageViewTracker`. Add `GlobalClickTracker` next to it:

```tsx
// Add to imports at top:
import { GlobalClickTracker } from "@/components/global-click-tracker";

// Add to JSX (after PageViewTracker, line ~108):
<WaitlistSheet />
<PageViewTracker />
<GlobalClickTracker />
```

**Step 4: Commit**

```bash
git add src/components/GlobalClickTracker.tsx src/app/layout.tsx src/__tests__/components/global-click-tracker.test.tsx
git commit -m "feat: add GlobalClickTracker for automatic data-track-event instrumentation"
```

---

## Task 5: Write error/404 tracking tests (TDD)

**Files:**
- Create: `src/__tests__/components/error-boundary.test.tsx`

**Step 1: Write failing tests**

```tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import GlobalError from "@/app/global-error";
import { NotFoundTracker } from "@/components/not-found-tracker";

vi.mock("@/lib/analytics", () => ({ track: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/some-page",
}));

import { track } from "@/lib/analytics";

beforeEach(() => vi.clearAllMocks());

describe("GlobalError", () => {
  it("calls track with runtime_error on mount", () => {
    const error = new Error("Test error");
    render(<GlobalError error={error} reset={() => {}} />);
    expect(track).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "runtime_error",
        properties: expect.objectContaining({ message: "Test error" }),
      })
    );
  });

  it("renders a retry button", () => {
    const { getByRole } = render(
      <GlobalError error={new Error("x")} reset={() => {}} />
    );
    expect(getByRole("button", { name: /try again/i })).toBeTruthy();
  });
});

describe("NotFoundTracker", () => {
  it("calls track with page_not_found on mount", () => {
    render(<NotFoundTracker />);
    expect(track).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "page_not_found",
        properties: expect.objectContaining({ path: "/some-page" }),
      })
    );
  });
});
```

**Step 2: Run tests to confirm they fail**

```bash
bun test src/__tests__/components/error-boundary.test.tsx
```

Expected: FAIL — files don't exist yet.

---

## Task 6: Create global-error.tsx and NotFoundTracker

**Files:**
- Create: `src/app/global-error.tsx`
- Create: `src/components/NotFoundTracker.tsx`
- Modify: `src/app/not-found.tsx`

**Step 1: Create global-error.tsx**

`src/app/global-error.tsx` is Next.js's root error boundary. It must include `<html>` and `<body>`.

```tsx
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();

  useEffect(() => {
    track({
      event: "runtime_error",
      properties: {
        message: error.message,
        digest: error.digest ?? "",
        path: pathname,
      },
    });
  }, [error, pathname]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-sm opacity-60">
          We&apos;ve been notified and are looking into it.
        </p>
        <button
          onClick={reset}
          className="mt-2 rounded border px-4 py-2 text-sm hover:opacity-70 transition-opacity"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
```

**Step 2: Create NotFoundTracker.tsx**

```tsx
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";

export function NotFoundTracker() {
  const pathname = usePathname();

  useEffect(() => {
    track({
      event: "page_not_found",
      properties: { path: pathname },
    });
  }, [pathname]);

  return null;
}
```

**Step 3: Update not-found.tsx to use NotFoundTracker**

Open `src/app/not-found.tsx`. It is currently a Server Component. Add the tracker by importing and including it wrapped in Suspense:

```tsx
import SectionHeader from "@/components/section-header";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Suspense } from "react";
import { NotFoundTracker } from "@/components/not-found-tracker";

export const metadata = {
  title: "404 Page Not Found",
  description: "The page you are looking for could not be found.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-40">
      <Suspense fallback={null}>
        <NotFoundTracker />
      </Suspense>
      <SectionHeader
        text="The page you are looking for could not be found."
        eyebrow="404 not found"
        center={true}
        as="h1"
        size="h3"
      />
      <Link href="/" className="mt-6">
        <Button className="mx-auto">Return to home</Button>
      </Link>
    </div>
  );
}
```

**Step 4: Run tests to confirm they pass**

```bash
bun test src/__tests__/components/error-boundary.test.tsx
```

Expected: PASS all 3 tests.

**Step 5: Commit**

```bash
git add src/app/global-error.tsx src/components/NotFoundTracker.tsx src/app/not-found.tsx src/__tests__/components/error-boundary.test.tsx
git commit -m "feat: track 404 and runtime errors via global-error.tsx and NotFoundTracker"
```

---

## Task 7: Instrument Navbar with data-track attributes

**Files:**
- Modify: `src/components/Navbar.tsx`

**Step 1: Add data-track attributes**

The Navbar has these interactive elements to instrument. Apply the exact edits below.

**Logo link** (around line 140): add attributes to the `<Link>`:

```tsx
<Link
  className="flex items-center shrink-0"
  href="/"
  onClick={() => setMobileMenuOpen(false)}
  data-track-event="nav_link_clicked"
  data-track-label="logo"
  data-track-section="navbar"
>
```

**Desktop "Free Trial" button** (inside the `<Link href={links.dashboard}>` around line 162): add on the `<Link>`:

```tsx
<Link
  href={links.dashboard}
  className="flex items-center"
  data-track-event="cta_click"
  data-track-label="nav_free_trial_desktop"
  data-track-section="navbar"
>
```

**Announcement bar waitlist button** (around line 64): add on the `<button>`:

```tsx
<button
  onClick={() => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("waitlistSheet", "true");
    router.replace(`${pathname}?${params.toString()}`);
  }}
  className="cursor-pointer text-primary hover:underline"
  data-track-event="waitlist_opened"
  data-track-label="announcement_bar"
  data-track-section="announcement_bar"
>
```

**Mobile menu links** (the `routes.map()` block around line 216): add on the `<Link>`:

```tsx
<Link
  href={link.href}
  key={link.href}
  data-track-event="nav_link_clicked"
  data-track-label={link.label.toLowerCase()}
  data-track-section="navbar_mobile"
>
```

**Mobile "Free Trial" `<Link>`** (around line 229):

```tsx
<Link
  href={links.dashboard}
  className="px-6"
  data-track-event="cta_click"
  data-track-label="nav_free_trial_mobile"
  data-track-section="navbar"
>
```

**Step 2: Verify existing layout wrapper tests still pass**

```bash
bun test src/__tests__/components/layout-wrapper.test.tsx
```

**Step 3: Commit**

```bash
git add src/components/Navbar.tsx
git commit -m "feat: add data-track-event attributes to Navbar"
```

---

## Task 8: Instrument Footer with data-track attributes

**Files:**
- Modify: `src/components/Footer.tsx`

**Step 1: Add data-track attributes to nav links**

In the `NAVIGATION.map()` section, update the rendered `<Link>` (around line 75):

```tsx
<Link
  href={link.href!}
  {...(link.external
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {})}
  className="eyebrow-sm opacity-50 transition-opacity hover:opacity-100"
  data-track-event={link.external ? "external_link_clicked" : "footer_link_clicked"}
  data-track-label={link.label.toLowerCase().replace(/\s+/g, "_")}
  data-track-section="footer"
>
```

Update the waitlist `<a>` (around line 68):

```tsx
<a
  onClick={handleWaitlistClick}
  className="cursor-pointer eyebrow-sm opacity-50 font-normal normal-case text-xs transition-opacity hover:opacity-100"
  data-track-event="waitlist_opened"
  data-track-label="footer_waitlist"
  data-track-section="footer"
>
```

Update the award badge `<Link>` elements (around line 99):

```tsx
<Link
  key={award.alt}
  href={award.href}
  target="_blank"
  rel="noopener noreferrer"
  className="transition-opacity hover:opacity-60"
  aria-label={award.alt}
  data-track-event="external_link_clicked"
  data-track-label={award.alt.toLowerCase().replace(/\s+/g, "_")}
  data-track-section="footer_awards"
>
```

**Step 2: Commit**

```bash
git add src/components/Footer.tsx
git commit -m "feat: add data-track-event attributes to Footer"
```

---

## Task 9: Instrument home section CTAs and cards

**Files:**
- Modify: `src/components/home/Pricing.tsx`
- Modify: `src/components/home/SuccessStories.tsx`
- Modify: `src/components/success-stories/Card.tsx`

**`Pricing.tsx` — "View on Github" link** (around line 49):

```tsx
<Link
  href="https://github.com/Nixtla"
  data-track-event="external_link_clicked"
  data-track-label="pricing_github"
  data-track-section="pricing"
>
```

**`Pricing.tsx` — "Book a Call" link** (around line 82):

```tsx
<Link
  href={links.meeting}
  data-track-event="cta_click"
  data-track-label="pricing_enterprise_book_call"
  data-track-section="pricing"
>
```

**`SuccessStories.tsx` — carousel prev button** (around line 52):

```tsx
<Button
  onClick={() => api?.scrollPrev()}
  disabled={!canScrollPrev}
  aria-label="Previous slide"
  variant="secondary"
  className="size-7 flex items-center justify-center disabled:opacity-30 transition-opacity"
  data-track-event="carousel_navigated"
  data-track-label="prev"
  data-track-section="success_stories"
>
```

**`SuccessStories.tsx` — carousel next button** (around line 63):

```tsx
<Button
  onClick={() => api?.scrollNext()}
  disabled={!canScrollNext}
  aria-label="Next slide"
  variant="secondary"
  className="size-7 flex items-center justify-center disabled:opacity-30 transition-opacity"
  data-track-event="carousel_navigated"
  data-track-label="next"
  data-track-section="success_stories"
>
```

**`Card.tsx` — the root `<Link>`** (line 27):

```tsx
<Link
  href={`/success-stories/${story.metadata.slug}`}
  className={`flex flex-col group ${className}`}
  data-track-event="success_story_clicked"
  data-track-label={story.metadata.slug}
  data-track-section="success_stories"
>
```

**Step 2: Commit**

```bash
git add src/components/home/Pricing.tsx src/components/home/SuccessStories.tsx src/components/success-stories/Card.tsx
git commit -m "feat: add data-track-event to Pricing, SuccessStories carousel, and story cards"
```

---

## Task 10: Write analytics coverage regression test

**Files:**
- Create: `src/__tests__/analytics-coverage.test.ts`

This test acts as a lint rule: if a key component loses its tracking attributes, the test fails.

**Step 1: Write the test**

```ts
import fs from "fs";
import path from "path";

const read = (file: string) =>
  fs.readFileSync(path.join(process.cwd(), file), "utf-8");

/**
 * Checks that a file contains at least one data-track-event attribute.
 * This is a regression guard — if instrumentation is accidentally removed, this fails.
 */
const hasTracking = (file: string) => read(file).includes("data-track-event");

describe("Analytics coverage — key components must have data-track-event attributes", () => {
  const keyComponents: [string, string][] = [
    ["Navbar", "src/components/Navbar.tsx"],
    ["Footer", "src/components/Footer.tsx"],
    ["SuccessStories carousel", "src/components/home/SuccessStories.tsx"],
    ["Success story Card", "src/components/success-stories/Card.tsx"],
    ["Pricing CTAs", "src/components/home/Pricing.tsx"],
  ];

  test.each(keyComponents)("%s (%s)", (_, file) => {
    expect(hasTracking(file)).toBe(true);
  });
});

describe("Analytics coverage — error/404 tracking", () => {
  it("global-error.tsx tracks runtime errors", () => {
    expect(read("src/app/global-error.tsx")).toContain("runtime_error");
  });

  it("not-found.tsx includes NotFoundTracker", () => {
    expect(read("src/app/not-found.tsx")).toContain("NotFoundTracker");
  });

  it("NotFoundTracker tracks page_not_found", () => {
    expect(read("src/components/NotFoundTracker.tsx")).toContain(
      "page_not_found"
    );
  });
});

describe("Analytics coverage — layout mounts GlobalClickTracker", () => {
  it("layout.tsx includes GlobalClickTracker", () => {
    expect(read("src/app/layout.tsx")).toContain("GlobalClickTracker");
  });
});
```

**Step 2: Run to confirm it passes**

```bash
bun test src/__tests__/analytics-coverage.test.ts
```

Expected: PASS — all components now have tracking after previous tasks.

**Step 3: Commit**

```bash
git add src/__tests__/analytics-coverage.test.ts
git commit -m "test: add analytics coverage regression test for data-track-event attributes"
```

---

## Task 11: Update CLAUDE.md with data-track convention

**Files:**
- Modify: `CLAUDE.md`

**Step 1: Add the convention note**

Find the `### Integration Services` section and append this subsection after the existing bullet points:

```markdown
#### Analytics Instrumentation Convention (`data-track-*`)

Every `<button>`, `<Link>`, or `<a>` in a non-UI-primitive component (i.e., NOT in `src/components/ui/`) **must** have a `data-track-event` attribute. The `GlobalClickTracker` in `layout.tsx` picks these up automatically and calls `track()`.

**Required attribute:**
- `data-track-event` — event name from `WellKnownEvent` in `src/lib/analytics.ts`

**Optional attributes:**
- `data-track-label` — human-readable label for the element (e.g. `hero_cta`, `logo`)
- `data-track-section` — page section where the element lives (e.g. `navbar`, `footer`, `hero`)
- `data-track-href` — destination URL for links

**Example:**
```html
<button
  data-track-event="cta_click"
  data-track-label="hero_get_started"
  data-track-section="hero"
>
  Get Started
</button>
```

**Enforcement:** `src/__tests__/analytics-coverage.test.ts` is a regression test that verifies key components have tracking. When adding a new interactive component to the key list, add it to this test too.

**Note:** Components that already use direct `track()` calls via `onClick` (e.g., `CTA.js`, `Industries.js`) do NOT need to be migrated to `data-track-*` — both approaches coexist.
```

**Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: document data-track-event convention in CLAUDE.md"
```

---

## Task 12: Run the full test suite and verify

**Step 1: Run all tests**

```bash
bun test
```

Expected: All tests pass, including:
- `csp-headers.test.ts` — CSP domains verified
- `global-click-tracker.test.tsx` — GlobalClickTracker behavior
- `error-boundary.test.tsx` — 404 + error tracking
- `analytics-coverage.test.ts` — instrumentation regression guard
- All pre-existing tests — no regressions

**Step 2: Final commit if anything was adjusted**

```bash
git add -p
git commit -m "fix: address any test suite issues from analytics instrumentation"
```

---

## Summary of all new/modified files

| Action | File | Purpose |
|---|---|---|
| Modify | `next.config.mjs` | Fix CSP |
| Create | `src/components/GlobalClickTracker.tsx` | Auto click tracking |
| Modify | `src/app/layout.tsx` | Mount GlobalClickTracker |
| Create | `src/app/global-error.tsx` | Root error tracking |
| Create | `src/components/NotFoundTracker.tsx` | 404 tracking |
| Modify | `src/app/not-found.tsx` | Include NotFoundTracker |
| Modify | `src/components/Navbar.tsx` | data-track attributes |
| Modify | `src/components/Footer.tsx` | data-track attributes |
| Modify | `src/components/home/Pricing.tsx` | data-track attributes |
| Modify | `src/components/home/SuccessStories.tsx` | data-track carousel |
| Modify | `src/components/success-stories/Card.tsx` | data-track card links |
| Modify | `CLAUDE.md` | Document convention |
| Create | `src/__tests__/security/csp-headers.test.ts` | CSP regression |
| Create | `src/__tests__/components/global-click-tracker.test.tsx` | Unit tests |
| Create | `src/__tests__/components/error-boundary.test.tsx` | Unit tests |
| Create | `src/__tests__/analytics-coverage.test.ts` | Coverage regression |
