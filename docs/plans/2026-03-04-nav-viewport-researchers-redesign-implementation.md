# Nav Viewport Mode + Researchers Page Redesign — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Increase nav hover contrast, enable Radix NavigationMenu viewport mode with smooth animations, and redesign the researchers page to reuse home page visual patterns.

**Architecture:** Three independent changes on the `development` branch. Task 1 modifies `navigation-menu.jsx` hover colors. Task 2 modifies `navigation-menu.jsx` viewport/content classes and `navigationMenu.tsx` to enable viewport mode. Task 3 rewrites `researchers-and-students/page.tsx` to use AwardBadge laurels and home-style hero. No new components or dependencies.

**Tech Stack:** Next.js 16, Radix UI NavigationMenu, TailwindCSS v4, AwardBadge component

---

### Task 1: Increase Navigation Hover Contrast

**Files:**
- Modify: `src/components/ui/navigation-menu.jsx:46-48` (navigationMenuTriggerStyle)
- Modify: `src/components/ui/navigation-menu.jsx:99-110` (NavigationMenuLink)

**Step 1: Update `navigationMenuTriggerStyle` hover/focus/active colors**

In `src/components/ui/navigation-menu.jsx`, replace the CVA string on line 47. Change every `bg-secondary` to `bg-accent`:

```jsx
const navigationMenuTriggerStyle = cva(
  "group inline-flex h-8 w-max items-center justify-center rounded-md bg-background px-2 py-1 text-sm font-medium hover:bg-accent hover:text-foreground focus:bg-accent focus:text-foreground disabled:pointer-events-none disabled:opacity-50 data-[state=open]:hover:bg-accent data-[state=open]:text-foreground data-[state=open]:focus:bg-accent data-[state=open]:bg-accent/50 focus-visible:ring-ring/50 outline-none transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:outline-1"
);
```

**Step 2: Update `NavigationMenuLink` hover/focus/active colors**

In the same file, update the className string in `NavigationMenuLink`. Change every `bg-secondary` to `bg-accent`:

```jsx
"data-[active=true]:focus:bg-accent data-[active=true]:hover:bg-accent data-[active=true]:bg-accent/50 data-[active=true]:text-foreground hover:bg-accent hover:text-foreground focus:bg-accent focus:text-foreground focus-visible:ring-ring/50 [&_svg:not([class*='text-'])]:text-muted-foreground flex flex-col gap-1 rounded-sm p-2 text-sm transition-all outline-none focus-visible:ring-[3px] focus-visible:outline-1 [&_svg:not([class*='size-'])]:size-4"
```

**Step 3: Verify dev server shows visible hover contrast**

Run: `curl -s http://localhost:3000 | head -c 200` (verify server is running)

Manually check: hover over nav items — should show blue-tinted `#bfd1ff` background.

---

### Task 2: Enable NavigationMenu Viewport Mode

**Files:**
- Modify: `src/components/layout/navigationMenu/navigationMenu.tsx:22` (remove `viewport={false}`)
- Modify: `src/components/ui/navigation-menu.jsx:66-78` (NavigationMenuContent — clean up classes)
- Modify: `src/components/ui/navigation-menu.jsx:80-97` (NavigationMenuViewport — add transitions)

**Step 1: Enable viewport in `navigationMenu.tsx`**

In `src/components/layout/navigationMenu/navigationMenu.tsx` line 22, change:

```tsx
// FROM:
<NavigationMenu viewport={false}>

// TO:
<NavigationMenu>
```

This defaults `viewport` to `true`, which renders `<NavigationMenuViewport />` inside the Root.

**Step 2: Clean up `NavigationMenuContent` classes**

In `src/components/ui/navigation-menu.jsx`, replace the `NavigationMenuContent` function (lines 66-78) with:

```jsx
function NavigationMenuContent({ className, ...props }) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={cn(
        "data-[motion^=from-]:animate-in data-[motion^=to-]:animate-out data-[motion^=from-]:fade-in data-[motion^=to-]:fade-out data-[motion=from-end]:slide-in-from-right-52 data-[motion=from-start]:slide-in-from-left-52 data-[motion=to-end]:slide-out-to-right-52 data-[motion=to-start]:slide-out-to-left-52 top-0 left-0 w-full p-2 pr-2.5 md:absolute md:w-auto",
        "**:data-[slot=navigation-menu-link]:focus:ring-0 **:data-[slot=navigation-menu-link]:focus:outline-none",
        className
      )}
      {...props}
    />
  );
}
```

This removes the entire second string of `group-data-[viewport=false]` classes that are no longer needed.

**Step 3: Add smooth transitions to `NavigationMenuViewport`**

In the same file, replace the `NavigationMenuViewport` function (lines 80-97) with:

```jsx
function NavigationMenuViewport({ className, ...props }) {
  return (
    <div
      className={cn(
        "absolute top-full left-0 isolate z-50 flex justify-center"
      )}
    >
      <NavigationMenuPrimitive.Viewport
        data-slot="navigation-menu-viewport"
        className={cn(
          "origin-top-center bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-90 relative mt-1.5 h-[var(--radix-navigation-menu-viewport-height)] w-full overflow-hidden rounded-md border shadow-lg md:w-[var(--radix-navigation-menu-viewport-width)] transition-[width,height] duration-300 ease-in-out",
          className
        )}
        {...props}
      />
    </div>
  );
}
```

Key addition: `transition-[width,height] duration-300 ease-in-out` enables smooth resize between panels.

**Step 4: Verify animations work**

Run dev server, hover between Use Cases → Developers → Resources. The viewport should:
- Fade in on first open
- Smoothly resize width/height when switching items
- Content should slide left/right directionally
- Fade out on close

---

### Task 3: Redesign Researchers & Students Page

**Files:**
- Modify: `src/app/researchers-and-students/page.tsx` (full rewrite)

**Step 1: Rewrite the page**

Replace the entire file content with the new version that:
- Makes it a `"use client"` component (needed for AwardBadge)
- Removes `metadata` export (not allowed in client components — will add via `generateMetadata` pattern or layout)
- Hero uses `eyebrow` class and SalesHero spacing pattern
- "How It Works" uses `AwardBadge` with laurel wreaths instead of icon circles
- Each step renders its Lucide icon where the award logo would go
- Grid is `md:grid-cols-3` for 3 steps
- What's Included and Bottom CTA sections stay the same

```tsx
"use client";

import { Mail, Clock, Zap, Check, Heart, MoveRight } from "lucide-react";
import AwardBadge from "@/components/laurel-wreath-award/AwardBadge";
import SectionHeader from "@/components/section-header";

const steps = [
  {
    icon: Mail,
    title: "SEND US AN EMAIL",
    subtitle: "APPLY AT SUPPORT@NIXTLA.IO",
  },
  {
    icon: Clock,
    title: "WE VALIDATE",
    subtitle: "RESEARCH VERIFICATION",
  },
  {
    icon: Zap,
    title: "START BUILDING",
    subtitle: "10,000 CALLS / MONTH",
  },
];

const includedItems = [
  "Up to 10,000 API calls per month",
  "6-month subscription after validation",
  "Full access to TimeGPT models",
  "Available for students & researchers",
  "No credit card required",
];

const inReturnItems = [
  "Cite Nixtla in your publications",
  "Share your research with us \u2014 we\u2019d love to see it!",
];

export default function ResearchersAndStudentsPage() {
  return (
    <>
      {/* Hero */}
      <section>
        <div className="flex flex-col items-center md:items-start justify-center text-center md:text-left">
          <span className="eyebrow text-muted-foreground">
            For Researchers & Students
          </span>
          <h1 className="pt-8 lg:pt-10">
            Free API Access
            <br />
            <span className="font-dot-gothic">for Research</span>
          </h1>
          <p className="mt-6 text-sm md:max-w-md">
            Get up to 10,000 API calls per month for 6 months — completely free
            — as long as it&apos;s for research purposes.
          </p>
          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row">
            <a
              href="mailto:support@nixtla.io"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-6 text-sm font-medium transition-all"
              data-track-event="cta_click"
              data-track-label="hero_apply_via_email"
              data-track-section="hero"
            >
              Apply via Email
              <MoveRight className="ml-2 size-4" strokeWidth={1} />
            </a>
            <span className="text-sm text-muted-foreground">
              support@nixtla.io
            </span>
          </div>
        </div>
      </section>

      {/* How It Works — Laurel Wreaths */}
      <section>
        <div className="mx-auto max-w-5xl">
          <SectionHeader
            eyebrow="How It Works"
            text="Three simple steps"
            center
            as="h2"
            size="h2"
          />
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-10 lg:mt-16">
            {steps.map((step) => (
              <AwardBadge
                key={step.title}
                logo={
                  <step.icon
                    className="size-8 text-foreground"
                    strokeWidth={1}
                  />
                }
                title={step.title}
                subtitle={step.subtitle}
              />
            ))}
          </div>
        </div>
      </section>

      {/* What's Included */}
      <section>
        <div className="mx-auto max-w-3xl">
          <SectionHeader
            eyebrow="What's Included"
            text="Everything you need to get started"
            center
            as="h2"
            size="h2"
          />
          <div className="mt-12 rounded-lg border border-border p-8 lg:mt-16">
            <ul className="space-y-4">
              {includedItems.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check
                    className="mt-0.5 size-5 shrink-0 text-foreground"
                    strokeWidth={1}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 border-l-4 border-accent bg-accent/10 rounded-r-md p-5">
              <div className="flex items-center gap-2 mb-3">
                <Heart className="size-4 text-foreground" strokeWidth={1} />
                <span className="eyebrow-sm text-foreground">
                  In return, we ask that you
                </span>
              </div>
              <ul className="space-y-2 pl-6">
                {inReturnItems.map((item) => (
                  <li
                    key={item}
                    className="list-disc text-sm text-muted-foreground"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-background-2">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-h2">Ready to get started?</h2>
          <p className="mt-4 text-muted-foreground">
            Send your research details and university affiliation to get
            validated.
          </p>
          <div className="mt-8">
            <a
              href="mailto:support@nixtla.io"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-6 text-sm font-medium transition-all"
              data-track-event="cta_click"
              data-track-label="bottom_cta_email"
              data-track-section="cta"
            >
              support@nixtla.io
              <MoveRight className="ml-2 size-4" strokeWidth={1} />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
```

**Step 2: Add metadata via a separate layout or `generateMetadata`**

Since the page is now `"use client"`, `export const metadata` won't work. Create a layout file to hold the metadata:

Create: `src/app/researchers-and-students/layout.tsx`

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Researchers & Students — Free API Access | Nixtla",
  description:
    "Get up to 10,000 free API calls per month for 6 months for academic research. Full access to TimeGPT models.",
  alternates: {
    canonical: "/researchers-and-students",
  },
};

export default function ResearchersAndStudentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
```

**Step 3: Verify the page renders**

Run: `curl -s http://localhost:3000/researchers-and-students | grep -c "laurel"`

Expected: at least 6 (two laurel images per step × 3 steps)

---

### Task 4: Run Tests and Commit

**Step 1: Run existing tests**

Run: `bun test`

Expected: All tests pass. The analytics coverage test may need updating if it tracks the researchers page.

**Step 2: Commit all changes**

```bash
git add src/components/ui/navigation-menu.jsx \
       src/components/layout/navigationMenu/navigationMenu.tsx \
       src/app/researchers-and-students/page.tsx \
       src/app/researchers-and-students/layout.tsx
git commit -m "feat: nav viewport mode, higher contrast hover, researchers page laurels

- Enable Radix NavigationMenu viewport mode for smooth cross-panel
  width/height transitions and directional slide animations
- Increase nav hover contrast from bg-secondary to bg-accent
- Redesign researchers page hero to match SalesHero pattern
- Replace step icons with AwardBadge laurel wreaths
- Move metadata to layout.tsx for client component compatibility

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```
