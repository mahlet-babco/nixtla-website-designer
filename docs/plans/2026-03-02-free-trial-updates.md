# Free Trial Updates — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add `/book-a-free-trial` page with new HubSpot form, `/free-trial` redirect API route, and referrer/UTM tracking.

**Architecture:** New page route copies the book-a-call pattern but uses HubSpot's new form builder embed method (script + `hs-form-frame` div). A separate API route at `/free-trial` acts as a configurable redirect gateway that preserves query params. The client page captures `document.referrer` for analytics.

**Tech Stack:** Next.js App Router, TypeScript, HubSpot new form embed, TailwindCSS

---

### Task 1: Create branch

**Step 1: Create and switch to new branch**

Run: `git checkout -b free-trial-updates`
Expected: Switched to a new branch 'free-trial-updates'

---

### Task 2: Update `src/lib/links.ts`

**Files:**
- Modify: `src/lib/links.ts`
- Modify: `src/__tests__/lib/links.test.ts`

**Step 1: Write the failing test**

Add to `src/__tests__/lib/links.test.ts`:

```typescript
it("has a freeTrial link", () => {
  expect(links.freeTrial).toBe("/free-trial");
});
```

**Step 2: Run test to verify it fails**

Run: `bunx vitest run src/__tests__/lib/links.test.ts`
Expected: FAIL — Property 'freeTrial' does not exist

**Step 3: Update links.ts**

Change `src/lib/links.ts` to:

```typescript
export const links = {
  meeting: "/book-a-call",
  freeTrial: "/free-trial",
  dashboard: "https://dashboard.nixtla.io",
};
```

**Step 4: Run test to verify it passes**

Run: `bunx vitest run src/__tests__/lib/links.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/links.ts src/__tests__/lib/links.test.ts
git commit -m "feat: add freeTrial link to links registry"
```

---

### Task 3: Create `/free-trial` API redirect route

**Files:**
- Create: `src/app/free-trial/route.ts`
- Create: `src/__tests__/api/free-trial.test.ts`

**Step 1: Write the failing tests**

Create `src/__tests__/api/free-trial.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "@/app/free-trial/route";
import { NextRequest } from "next/server";

describe("GET /free-trial", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it("redirects to default URL when no env var set", () => {
    const request = new NextRequest("https://www.nixtla.io/free-trial");
    const response = GET(request);
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe("/book-a-free-trial");
  });

  it("preserves query parameters", () => {
    const request = new NextRequest(
      "https://www.nixtla.io/free-trial?utm_source=docs&utm_medium=banner"
    );
    const response = GET(request);
    expect(response.status).toBe(307);
    const location = response.headers.get("Location")!;
    expect(location).toContain("utm_source=docs");
    expect(location).toContain("utm_medium=banner");
  });

  it("uses FREE_TRIAL_REDIRECT_URL env var when set", () => {
    vi.stubEnv("FREE_TRIAL_REDIRECT_URL", "/custom-trial-page");
    const request = new NextRequest("https://www.nixtla.io/free-trial");
    const response = GET(request);
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe("/custom-trial-page");
  });

  it("merges query params with custom redirect URL", () => {
    vi.stubEnv("FREE_TRIAL_REDIRECT_URL", "/custom-trial-page");
    const request = new NextRequest(
      "https://www.nixtla.io/free-trial?utm_source=email"
    );
    const response = GET(request);
    const location = response.headers.get("Location")!;
    expect(location).toContain("/custom-trial-page");
    expect(location).toContain("utm_source=email");
  });

  it("sets cache-control to no-store", () => {
    const request = new NextRequest("https://www.nixtla.io/free-trial");
    const response = GET(request);
    expect(response.headers.get("Cache-Control")).toBe(
      "no-store, no-cache, must-revalidate"
    );
  });
});
```

**Step 2: Run test to verify it fails**

Run: `bunx vitest run src/__tests__/api/free-trial.test.ts`
Expected: FAIL — Cannot find module

**Step 3: Create the route**

Create `src/app/free-trial/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";

const DEFAULT_REDIRECT_URL = "/book-a-free-trial";

export function GET(request: NextRequest) {
  const targetBase =
    process.env.FREE_TRIAL_REDIRECT_URL || DEFAULT_REDIRECT_URL;

  const searchParams = request.nextUrl.searchParams.toString();
  const target = searchParams ? `${targetBase}?${searchParams}` : targetBase;

  return new NextResponse(null, {
    status: 307,
    headers: {
      Location: target,
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
```

**Step 4: Run test to verify it passes**

Run: `bunx vitest run src/__tests__/api/free-trial.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/app/free-trial/route.ts src/__tests__/api/free-trial.test.ts
git commit -m "feat: add /free-trial redirect API route"
```

---

### Task 4: Create `useHubSpotNewForm` hook

**Files:**
- Create: `src/hooks/useHubSpotNewForm.ts`

**Step 1: Create the hook**

This hook handles the new HubSpot form editor embed. Unlike the legacy hook that uses `hbspt.forms.create()`, the new embed uses a deferred script + a `hs-form-frame` div with data attributes.

Create `src/hooks/useHubSpotNewForm.ts`:

```typescript
"use client";

import { useEffect } from "react";

interface HubSpotNewFormOptions {
  portalId: string;
  formId: string;
  region: string;
}

let scriptLoaded = false;

export function useHubSpotNewForm(options: HubSpotNewFormOptions) {
  useEffect(() => {
    const { portalId } = options;
    const scriptSrc = `https://js.hsforms.net/forms/embed/${portalId}.js`;

    if (
      !document.querySelector(`script[src="${scriptSrc}"]`)
    ) {
      const script = document.createElement("script");
      script.src = scriptSrc;
      script.defer = true;
      script.onload = () => {
        scriptLoaded = true;
      };
      document.head.appendChild(script);
    } else {
      scriptLoaded = true;
    }

    return () => {
      // Script stays loaded for potential re-renders
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
```

**Step 2: Commit**

```bash
git add src/hooks/useHubSpotNewForm.ts
git commit -m "feat: add useHubSpotNewForm hook for new editor embed"
```

---

### Task 5: Create `/book-a-free-trial` route — `styles.ts`

**Files:**
- Create: `src/app/book-a-free-trial/styles.ts`

**Step 1: Create styles for new HubSpot form builder**

The new form builder uses `.hsfc-*` classes. Create `src/app/book-a-free-trial/styles.ts`:

```typescript
export const hubspotNewFormStyles = `
  /* New HubSpot Form Builder styles (.hsfc-* classes) */
  .hs-form-frame {
    width: 100%;
  }

  .hs-form-frame .hsfc-Form {
    width: 100%;
  }

  .hs-form-frame .hsfc-Row {
    margin-bottom: 16px;
  }

  .hs-form-frame .hsfc-TextField label,
  .hs-form-frame .hsfc-SelectField label,
  .hs-form-frame .hsfc-PhoneField label,
  .hs-form-frame .hsfc-TextAreaField label {
    font-size: 0.875rem;
    font-weight: 500;
    letter-spacing: 0.28px;
    text-transform: uppercase;
    font-family: "Supply";
    display: block;
    margin-bottom: 4px;
  }

  .hs-form-frame .hsfc-TextField input,
  .hs-form-frame .hsfc-SelectField select,
  .hs-form-frame .hsfc-PhoneField input,
  .hs-form-frame .hsfc-TextAreaField textarea {
    width: 100% !important;
    padding: 8px 12px !important;
    border-radius: 1px !important;
    border: 1px solid #e5e7eb !important;
    font-size: 1rem;
    background: transparent;
  }

  .hs-form-frame .hsfc-TextField input:focus,
  .hs-form-frame .hsfc-SelectField select:focus,
  .hs-form-frame .hsfc-PhoneField input:focus,
  .hs-form-frame .hsfc-TextAreaField textarea:focus {
    background: #fff !important;
    border: 1px solid #000 !important;
    outline: none !important;
  }

  .hs-form-frame .hsfc-Button button[type="submit"] {
    width: 100% !important;
    padding: 12px 24px !important;
    margin-top: 20px !important;
    background-color: #000 !important;
    color: #fff !important;
    border-radius: 1px !important;
    border: none !important;
    cursor: pointer !important;
    font-family: "Supply";
    text-transform: uppercase;
    font-size: 0.875rem;
    letter-spacing: 0.5px;
  }

  .hs-form-frame .hsfc-Button button[type="submit"]:hover {
    background-color: #333 !important;
  }

  /* Error states */
  .hs-form-frame .hsfc-TextField .hsfc-FieldError,
  .hs-form-frame .hsfc-SelectField .hsfc-FieldError,
  .hs-form-frame .hsfc-PhoneField .hsfc-FieldError {
    color: oklch(57.7% 0.245 27.325) !important;
    font-size: 0.75rem;
    margin-top: 4px;
  }

  /* Dark mode */
  .dark .hs-form-frame .hsfc-TextField label,
  .dark .hs-form-frame .hsfc-SelectField label,
  .dark .hs-form-frame .hsfc-PhoneField label,
  .dark .hs-form-frame .hsfc-TextAreaField label {
    color: var(--foreground);
  }

  .dark .hs-form-frame .hsfc-TextField input,
  .dark .hs-form-frame .hsfc-SelectField select,
  .dark .hs-form-frame .hsfc-PhoneField input,
  .dark .hs-form-frame .hsfc-TextAreaField textarea {
    background: var(--background) !important;
    border-color: var(--border) !important;
    color: var(--foreground) !important;
  }

  .dark .hs-form-frame .hsfc-TextField input:focus,
  .dark .hs-form-frame .hsfc-SelectField select:focus,
  .dark .hs-form-frame .hsfc-PhoneField input:focus,
  .dark .hs-form-frame .hsfc-TextAreaField textarea:focus {
    background: var(--background) !important;
    border-color: var(--primary) !important;
  }

  .dark .hs-form-frame .hsfc-Button button[type="submit"] {
    background-color: var(--primary) !important;
    color: var(--primary-foreground) !important;
    border: 1px solid var(--border) !important;
  }

  .dark .hs-form-frame .hsfc-Button button[type="submit"]:hover {
    opacity: 0.7;
  }
`;
```

**Step 2: Commit**

```bash
git add src/app/book-a-free-trial/styles.ts
git commit -m "feat: add styles for new HubSpot form builder"
```

---

### Task 6: Create `/book-a-free-trial` route — `Client.tsx`

**Files:**
- Create: `src/app/book-a-free-trial/Client.tsx`

**Step 1: Create the client component**

This mirrors `book-a-call/Client.tsx` but uses the new HubSpot embed method and captures `document.referrer`.

Create `src/app/book-a-free-trial/Client.tsx`:

```typescript
"use client";

import Image from "next/image";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import SectionHeader from "@/components/section-header";
import { useHubSpotNewForm } from "@/hooks/useHubSpotNewForm";
import { hubspotNewFormStyles } from "./styles";
import { track } from "@/lib/analytics";

const PORTAL_ID = "45906594";
const FORM_ID = "6949295d-ac5c-44d9-8cf6-cad9f8aa4be0";
const REGION = "na1";

const BookAFreeTrialForm = () => {
  const searchParams = useSearchParams();

  useHubSpotNewForm({
    portalId: PORTAL_ID,
    formId: FORM_ID,
    region: REGION,
  });

  useEffect(() => {
    // Capture referrer for analytics if not already in UTM params
    const referrer = document.referrer;
    const utmReferrer = searchParams.get("utm_referrer");

    if (referrer && !utmReferrer) {
      track("free_trial_page_view", {
        utm_referrer: referrer,
        page: "/book-a-free-trial",
      });
    }
  }, [searchParams]);

  return (
    <section className="h-full items-start justify-center overflow-hidden grid grid-cols-1 gap-10 lg:gap-16 lg:grid-cols-2">
      <div>
        <SectionHeader
          eyebrow="Get Started"
          text="Book a Free Trial"
          center={false}
          as="h1"
          size="h2"
        />
        <p className="pt-6">
          Start your free trial with Nixtla to experience our time series
          forecasting solutions firsthand.
        </p>

        <div className="flex flex-wrap gap-4 pt-10 lg:pt-12">
          <Image
            src="/img/social_proof/PredictiveAnalytics_BestEstimatedROI.svg"
            alt="Best Estimated ROI"
            width={80}
            height={80}
          />
          <Image
            src="/img/social_proof/PredictiveAnalytics_BestResults.svg"
            alt="Best Results"
            width={80}
            height={80}
          />
          <Image
            src="/img/social_proof/PredictiveAnalytics_EasiestAdmin.svg"
            alt="Easiest Admin"
            width={80}
            height={80}
          />
          <Image
            src="/img/social_proof/PredictiveAnalytics_EasiestToDoBusinessWith.svg"
            alt="Easiest to Do Business With"
            width={80}
            height={80}
          />
        </div>
      </div>
      <div>
        <div
          className="hs-form-frame"
          data-region={REGION}
          data-form-id={FORM_ID}
          data-portal-id={PORTAL_ID}
        ></div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: hubspotNewFormStyles }} />
    </section>
  );
};

export default BookAFreeTrialForm;
```

**Step 2: Commit**

```bash
git add src/app/book-a-free-trial/Client.tsx
git commit -m "feat: add book-a-free-trial client component"
```

---

### Task 7: Create `/book-a-free-trial` route — `page.tsx`

**Files:**
- Create: `src/app/book-a-free-trial/page.tsx`

**Step 1: Create the server page component**

Create `src/app/book-a-free-trial/page.tsx`:

```typescript
import type { Metadata } from "next";
import BookAFreeTrialForm from "./Client";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";

export const metadata: Metadata = {
  title: "Book a Free Trial",
  description:
    "Start your free trial with Nixtla and experience enterprise-grade time series forecasting. Try TimeGPT with your own data.",
  alternates: {
    canonical: "/book-a-free-trial",
  },
  openGraph: {
    title: "Book a Free Trial with Nixtla",
    description:
      "Start your free trial and experience how TimeGPT can transform your forecasting pipeline.",
    url: "https://www.nixtla.io/book-a-free-trial",
  },
};

const contactPageSchema = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  name: "Book a Free Trial with Nixtla",
  description:
    "Start your free trial with Nixtla and experience enterprise-grade time series forecasting solutions.",
  url: "https://www.nixtla.io/book-a-free-trial",
  mainEntity: { "@id": "https://www.nixtla.io/#organization" },
};

export default function BookAFreeTrialPage() {
  return (
    <>
      <BreadcrumbSchema items={[{ name: "Book a Free Trial" }]} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactPageSchema) }}
      />
      <BookAFreeTrialForm />
    </>
  );
}
```

**Step 2: Commit**

```bash
git add src/app/book-a-free-trial/page.tsx
git commit -m "feat: add book-a-free-trial page with metadata and SEO"
```

---

### Task 8: Update sitemap

**Files:**
- Modify: `src/app/sitemap.ts`

**Step 1: Add new routes to sitemap**

In `src/app/sitemap.ts`, add after the `book-a-call` entry (line 86):

```typescript
    { url: `${baseUrl}/book-a-free-trial`, lastModified: new Date() },
```

**Step 2: Commit**

```bash
git add src/app/sitemap.ts
git commit -m "feat: add book-a-free-trial to sitemap"
```

---

### Task 9: Add env var to `.env.example`

**Files:**
- Modify: `.env.example`

**Step 1: Add FREE_TRIAL_REDIRECT_URL**

Append to `.env.example`:

```
# Free trial redirect target (default: /book-a-free-trial)
FREE_TRIAL_REDIRECT_URL=
```

**Step 2: Commit**

```bash
git add .env.example
git commit -m "chore: add FREE_TRIAL_REDIRECT_URL to .env.example"
```

---

### Task 10: Verify everything works

**Step 1: Run all tests**

Run: `bunx vitest run`
Expected: All tests pass

**Step 2: Run dev server and verify pages load**

Run: `bun run dev`
- Visit `http://localhost:3000/book-a-free-trial` — should show page with HubSpot form
- Visit `http://localhost:3000/free-trial` — should redirect to `/book-a-free-trial`
- Visit `http://localhost:3000/free-trial?utm_source=test` — should redirect with params preserved
- Visit `http://localhost:3000/book-a-call` — should still work (legacy form unchanged)

**Step 3: Run build**

Run: `bun run build`
Expected: Build succeeds without errors

---

### Task 11: Open PR from `free-trial-updates` to `development`

**Step 1: Push branch**

Run: `git push -u origin free-trial-updates`

**Step 2: Create PR**

```bash
gh pr create --base development --title "feat: add free trial page and redirect route" --body "$(cat <<'EOF'
## Summary
- Add `/book-a-free-trial` page with new HubSpot form builder embed
- Add `/free-trial` API redirect route (307) with configurable target via `FREE_TRIAL_REDIRECT_URL` env var
- Preserve all query parameters through the redirect
- Capture `document.referrer` for analytics tracking
- Add `freeTrial` link to links registry
- Add new routes to sitemap

## New HubSpot Form
Uses the new HubSpot form editor (not legacy). Embeds via `hs-form-frame` div with data attributes instead of `hbspt.forms.create()`. Styles target `.hsfc-*` classes with light/dark mode support.

## Test plan
- [ ] Visit `/book-a-free-trial` — form renders and submits
- [ ] Visit `/free-trial` — redirects to `/book-a-free-trial`
- [ ] Visit `/free-trial?utm_source=test&utm_medium=cpc` — params preserved in redirect
- [ ] Set `FREE_TRIAL_REDIRECT_URL` env var — redirect target changes
- [ ] `/book-a-call` still works (legacy form unchanged)
- [ ] Dark mode styling works on new form
- [ ] All existing tests pass

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```
