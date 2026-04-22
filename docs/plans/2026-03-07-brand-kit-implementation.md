# Brand Kit Page Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Create a `/brand-kit` page where visitors can preview and download Nixtla brand assets (logos, fonts, colors, backgrounds) and reference the design system.

**Architecture:** Single-page layout at `/brand-kit` composed of 7 sub-components inside `src/components/brand-kit/`. Client components only where interactivity is needed (copy-to-clipboard, downloads, sticky nav). Uses existing design patterns (full-bleed grids, SectionHeader, border-border cells, inner-padding).

**Tech Stack:** Next.js App Router, TypeScript, TailwindCSS v4, JSZip (new dependency for ZIP downloads), existing shadcn/ui primitives.

---

### Task 1: Create git branch and install JSZip

**Files:**
- Modify: `package.json` (add jszip dependency)

**Step 1: Create the brand-kit branch**

```bash
git checkout -b brand-kit
```

**Step 2: Install JSZip for ZIP downloads**

```bash
bun add jszip
```

**Step 3: Verify installation**

```bash
grep "jszip" package.json
```
Expected: `"jszip": "^3.x.x"` in dependencies

**Step 4: Commit**

```bash
git add package.json bun.lock
git commit -m "chore: add jszip dependency for brand kit downloads"
```

---

### Task 2: Create the brand-kit page route and layout

**Files:**
- Create: `src/app/brand-kit/page.tsx`

**Step 1: Create the page file**

```tsx
import type { Metadata } from "next";
import BrandKitHero from "@/components/brand-kit/BrandKitHero";
import BrandKitNav from "@/components/brand-kit/BrandKitNav";
import LogosSection from "@/components/brand-kit/LogosSection";
import TypographySection from "@/components/brand-kit/TypographySection";
import ColorsSection from "@/components/brand-kit/ColorsSection";
import SpacingSection from "@/components/brand-kit/SpacingSection";
import BackgroundsSection from "@/components/brand-kit/BackgroundsSection";

export const metadata: Metadata = {
  title: "Brand Kit | Nixtla",
  description:
    "Download Nixtla brand assets — logos, fonts, colors, backgrounds, and design system reference.",
};

export default function BrandKitPage() {
  return (
    <div>
      <BrandKitHero />
      <BrandKitNav />
      <LogosSection />
      <TypographySection />
      <ColorsSection />
      <SpacingSection />
      <BackgroundsSection />
    </div>
  );
}
```

**Step 2: Create placeholder components so the page compiles**

Create `src/components/brand-kit/` directory and 7 placeholder files. Each is a simple server component that renders a `<section>` with an id and the section name as heading text. These will be replaced in subsequent tasks.

Example for each placeholder:

```tsx
// src/components/brand-kit/BrandKitHero.tsx
export default function BrandKitHero() {
  return (
    <section id="hero">
      <h1>Brand <span className="font-dot-gothic">Kit</span></h1>
    </section>
  );
}
```

Create identical placeholders for: `BrandKitNav.tsx`, `LogosSection.tsx`, `TypographySection.tsx`, `ColorsSection.tsx`, `SpacingSection.tsx`, `BackgroundsSection.tsx`.

**Step 3: Verify the page compiles**

```bash
bun run build 2>&1 | tail -20
```
Expected: Build succeeds, `/brand-kit` route is listed.

**Step 4: Commit**

```bash
git add src/app/brand-kit/ src/components/brand-kit/
git commit -m "feat: scaffold brand-kit page route and placeholder components"
```

---

### Task 3: Build BrandKitHero

**Files:**
- Modify: `src/components/brand-kit/BrandKitHero.tsx`

**Step 1: Implement the hero section**

Follow the SalesHero pattern: left-aligned, eyebrow + h1 with `font-dot-gothic` accent.

```tsx
import SectionHeader from "@/components/section-header";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import Link from "next/link";

export default function BrandKitHero() {
  return (
    <section id="hero" className="flex flex-col items-start">
      <p className="eyebrow">Brand Resources</p>
      <h1 className="pt-6 lg:pt-8">
        Brand <span className="font-dot-gothic">Kit</span>
      </h1>
      <p className="pt-6 lg:pt-8 text-muted-foreground max-w-2xl text-lg">
        Everything you need to represent Nixtla. Download logos, explore our
        typography, colors, and design system.
      </p>
    </section>
  );
}
```

Key details:
- Use `.eyebrow` class (Supply font, uppercase, 1rem)
- `h1` with `font-dot-gothic` on "Kit"
- `text-muted-foreground` for the description
- `max-w-2xl` to constrain description width
- No rounded corners, no background image

**Step 2: Verify it renders**

```bash
bun run dev
```
Open `http://localhost:3000/brand-kit` and confirm the hero renders with correct typography.

**Step 3: Commit**

```bash
git add src/components/brand-kit/BrandKitHero.tsx
git commit -m "feat: implement BrandKitHero section"
```

---

### Task 4: Build BrandKitNav (sticky section navigation)

**Files:**
- Modify: `src/components/brand-kit/BrandKitNav.tsx`

**Step 1: Implement the sticky nav**

Client component with IntersectionObserver for active section highlighting.

```tsx
"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const sections = [
  { id: "logos", label: "Logos" },
  { id: "typography", label: "Typography" },
  { id: "colors", label: "Colors" },
  { id: "spacing", label: "Spacing" },
  { id: "backgrounds", label: "Backgrounds" },
];

export default function BrandKitNav() {
  const [activeSection, setActiveSection] = useState("logos");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );

    for (const section of sections) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const handleClick = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="sticky top-[var(--header-offset)] z-40 bg-background border-b border-border full-bleed">
      <nav className="inner-padding flex gap-1 overflow-x-auto py-3" aria-label="Brand kit sections">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => handleClick(section.id)}
            className={cn(
              "px-4 py-1.5 eyebrow-sm whitespace-nowrap transition-colors",
              activeSection === section.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            data-track-event="navigation_click"
            data-track-label={`brand_kit_nav_${section.id}`}
            data-track-section="brand_kit_nav"
          >
            {section.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
```

Key details:
- `sticky top-[var(--header-offset)]` — sticks below the navbar
- `full-bleed` to extend edge-to-edge
- `inner-padding` to re-align content
- `eyebrow-sm` for button text (Supply font, uppercase)
- Active state: `bg-primary text-primary-foreground` (dark pill on light, light pill on dark)
- No rounded corners on buttons
- `data-track-*` attributes for analytics
- `IntersectionObserver` with `-50% 0px -50% 0px` rootMargin to detect the "middle" section

**Step 2: Verify sticky behavior**

```bash
bun run dev
```
Open the page and scroll — the nav should stick below the header and highlight the current section.

**Step 3: Commit**

```bash
git add src/components/brand-kit/BrandKitNav.tsx
git commit -m "feat: implement sticky BrandKitNav with section tracking"
```

---

### Task 5: Build LogosSection

**Files:**
- Modify: `src/components/brand-kit/LogosSection.tsx`

**Step 1: Implement the logos section**

Client component for download functionality.

```tsx
"use client";

import Image from "next/image";
import SectionHeader from "@/components/section-header";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

const logos = [
  {
    src: "/img/logo/full-black.svg",
    label: "Full Logo — Light",
    filename: "nixtla-full-black.svg",
    bg: "bg-background",
    textColor: "text-foreground",
  },
  {
    src: "/img/logo/full-white.svg",
    label: "Full Logo — Dark",
    filename: "nixtla-full-white.svg",
    bg: "bg-primary",
    textColor: "text-primary-foreground",
  },
  {
    src: "/img/logo/icon-black.svg",
    label: "Icon — Light",
    filename: "nixtla-icon-black.svg",
    bg: "bg-background",
    textColor: "text-foreground",
  },
  {
    src: "/img/logo/icon-white.svg",
    label: "Icon — Dark",
    filename: "nixtla-icon-white.svg",
    bg: "bg-primary",
    textColor: "text-primary-foreground",
  },
];

async function downloadAllLogos() {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  await Promise.all(
    logos.map(async (logo) => {
      const response = await fetch(logo.src);
      const blob = await response.blob();
      zip.file(logo.filename, blob);
    })
  );

  const content = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(content);
  const a = document.createElement("a");
  a.href = url;
  a.download = "nixtla-logos.zip";
  a.click();
  URL.revokeObjectURL(url);
}

function downloadSingle(src: string, filename: string) {
  const a = document.createElement("a");
  a.href = src;
  a.download = filename;
  a.click();
}

export default function LogosSection() {
  return (
    <section id="logos">
      <SectionHeader
        eyebrow="Logos"
        text="Our Logos"
        as="h2"
        size="h3"
        center={false}
      />

      <div className="full-bleed grid grid-cols-1 md:grid-cols-2 mt-10 lg:mt-12">
        {logos.map((logo) => (
          <div
            key={logo.filename}
            className={`${logo.bg} border border-border flex flex-col items-center justify-center gap-6 p-12 md:p-16 lg:p-20 relative group`}
          >
            <Image
              src={logo.src}
              alt={logo.label}
              width={logo.src.includes("icon") ? 80 : 240}
              height={logo.src.includes("icon") ? 80 : 80}
              className="object-contain"
            />
            <div className={`flex items-center gap-4 ${logo.textColor}`}>
              <span className="eyebrow-sm">{logo.label}</span>
              <button
                onClick={() => downloadSingle(logo.src, logo.filename)}
                className={`p-2 border border-current opacity-60 hover:opacity-100 transition-opacity`}
                aria-label={`Download ${logo.label}`}
                data-track-event="asset_download"
                data-track-label={`logo_${logo.filename}`}
                data-track-section="brand_kit_logos"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-center mt-8">
        <Button
          onClick={() => downloadAllLogos()}
          variant="outline"
          className="gap-2"
          data-track-event="asset_download"
          data-track-label="logo_download_all"
          data-track-section="brand_kit_logos"
        >
          <Download className="w-4 h-4" />
          Download All Logos (.zip)
        </Button>
      </div>

      {/* Usage guidelines */}
      <div className="full-bleed grid grid-cols-1 md:grid-cols-3 mt-10 lg:mt-12">
        {[
          {
            title: "Clear Space",
            description:
              "Always maintain a minimum clear space around the logo equal to the height of the 'N' in Nixtla.",
          },
          {
            title: "Minimum Size",
            description:
              "The full logo should not be rendered smaller than 120px wide. The icon should not be smaller than 32px.",
          },
          {
            title: "Don'ts",
            description:
              "Do not stretch, rotate, recolor, add effects, or place the logo on busy backgrounds that reduce legibility.",
          },
        ].map((rule, i) => (
          <div
            key={i}
            className="border-t border-b md:border-t md:border-b border-border inner-padding py-8 flex flex-col gap-3"
          >
            <p className="eyebrow-sm">[{String(i + 1).padStart(2, "0")}]</p>
            <p className="font-medium">{rule.title}</p>
            <p className="text-muted-foreground text-sm">{rule.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
```

Key details:
- `full-bleed` grid for the logo cards
- 2x2 grid with `bg-background` (light) and `bg-primary` (dark) alternating backgrounds
- Individual download + "Download All" ZIP using dynamic `import("jszip")`
- Usage guidelines at the bottom using the Stats.tsx bracketed-number pattern `[01]`
- `data-track-event="asset_download"` on all download buttons
- No rounded corners

**Step 2: Verify logos render and downloads work**

```bash
bun run dev
```
Open the page, confirm 4 logo cards render with correct backgrounds. Click individual download buttons. Click "Download All" and confirm ZIP downloads.

**Step 3: Commit**

```bash
git add src/components/brand-kit/LogosSection.tsx
git commit -m "feat: implement LogosSection with download functionality"
```

---

### Task 6: Build TypographySection

**Files:**
- Modify: `src/components/brand-kit/TypographySection.tsx`

**Step 1: Implement the typography section**

Server component — no interactivity needed.

```tsx
import SectionHeader from "@/components/section-header";

const fonts = [
  {
    name: "NeueMontreal",
    role: "Primary",
    usage: "Headings & body text",
    weights: ["400 Book", "500 Medium"],
    specimen: "Aa Bb Cc Dd Ee Ff Gg",
    className: "font-sans",
  },
  {
    name: "Supply Mono",
    role: "Functional",
    usage: "Buttons, badges, eyebrow text",
    weights: ["200 Ultralight", "400 Regular", "500 Medium"],
    specimen: "Aa Bb Cc Dd Ee Ff Gg",
    className: "font-mono",
  },
  {
    name: "DotGothic16",
    role: "Accent",
    usage: "Decorative display text",
    weights: ["400 Regular"],
    specimen: "Aa Bb Cc Dd Ee Ff Gg",
    className: "font-dot-gothic",
  },
];

const headingScale = [
  { tag: "h1", size: "6.875rem", lineHeight: "92%", letterSpacing: "-2.2px", example: "Enterprise AI" },
  { tag: "h2", size: "3.125rem", lineHeight: "112%", letterSpacing: "-0.5px", example: "Forecasting Engine" },
  { tag: "h3", size: "2.375rem", lineHeight: "118%", letterSpacing: "-0.38px", example: "Time Series Models" },
  { tag: "h4", size: "2rem", lineHeight: "122%", letterSpacing: "-0.1px", example: "Anomaly Detection" },
  { tag: "h5", size: "1.75rem", lineHeight: "91%", letterSpacing: "0", example: "Real-Time Insights" },
];

export default function TypographySection() {
  return (
    <section id="typography">
      <SectionHeader
        eyebrow="Typography"
        text="Type System"
        as="h2"
        size="h3"
        center={false}
      />

      {/* Font families */}
      <div className="full-bleed grid grid-cols-1 md:grid-cols-3 mt-10 lg:mt-12">
        {fonts.map((font) => (
          <div
            key={font.name}
            className="border-t border-b md:border-t md:border-b border-border inner-padding py-10 flex flex-col gap-6"
          >
            <p className="eyebrow-sm text-muted-foreground">{font.role}</p>
            <p className={`text-4xl ${font.className}`}>{font.specimen}</p>
            <div className="flex flex-col gap-2">
              <p className="font-medium">{font.name}</p>
              <p className="text-muted-foreground text-sm">{font.usage}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {font.weights.map((w) => (
                  <span
                    key={w}
                    className="eyebrow-sm text-muted-foreground border border-border px-2 py-1"
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Heading scale */}
      <div className="mt-16 lg:mt-20">
        <p className="eyebrow-sm text-muted-foreground mb-8">Heading Scale</p>
        <div className="full-bleed flex flex-col">
          {headingScale.map((heading) => (
            <div
              key={heading.tag}
              className="border-t border-border inner-padding py-6 lg:py-8 flex flex-col md:flex-row md:items-baseline gap-4"
            >
              <div className="flex gap-4 items-baseline min-w-[200px] lg:min-w-[280px]">
                <span className="eyebrow-sm text-muted-foreground">
                  {heading.tag}
                </span>
                <span className="text-sm text-muted-foreground">
                  {heading.size} / {heading.lineHeight}
                </span>
              </div>
              <div className={`text-${heading.tag} truncate`}>
                {heading.example}
              </div>
            </div>
          ))}
          <div className="border-t border-border" />
        </div>
      </div>

      {/* Additional text styles */}
      <div className="mt-16 lg:mt-20">
        <p className="eyebrow-sm text-muted-foreground mb-8">Text Styles</p>
        <div className="full-bleed grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Eyebrow", className: "eyebrow", example: "SECTION TITLE" },
            { label: "Eyebrow Small", className: "eyebrow-sm", example: "LABEL TEXT" },
            { label: "Body", className: "", example: "Regular paragraph text used throughout the site. 16px, 130% line-height." },
            { label: "Caption", className: "caption", example: "Supporting caption text with reduced opacity." },
          ].map((style) => (
            <div
              key={style.label}
              className="border-t border-b border-border inner-padding py-8 flex flex-col gap-4"
            >
              <span className="eyebrow-sm text-muted-foreground">{style.label}</span>
              <p className={style.className}>{style.example}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

Key details:
- Three-column grid for font families using the Stats.tsx pattern
- Heading scale as a vertical list with actual rendered headings (`text-h1` through `text-h5`)
- Text styles grid showing eyebrow, body, caption specimens
- All uses `full-bleed` + `inner-padding` + `border-border`

**Step 2: Verify typography renders correctly**

```bash
bun run dev
```
Confirm font specimens render in their actual fonts, heading scale shows correct sizes, text styles render properly.

**Step 3: Commit**

```bash
git add src/components/brand-kit/TypographySection.tsx
git commit -m "feat: implement TypographySection with font specimens and heading scale"
```

---

### Task 7: Build ColorsSection

**Files:**
- Modify: `src/components/brand-kit/ColorsSection.tsx`

**Step 1: Implement the colors section**

Client component for click-to-copy functionality.

```tsx
"use client";

import { useState } from "react";
import SectionHeader from "@/components/section-header";

interface ColorSwatch {
  name: string;
  variable: string;
  lightValue: string;
  darkValue: string;
}

const primaryColors: ColorSwatch[] = [
  { name: "Background", variable: "--background", lightValue: "#f6f4f0", darkValue: "#222121" },
  { name: "Background 2", variable: "--background-2", lightValue: "#eae9e6", darkValue: "#272521" },
  { name: "Foreground", variable: "--primary", lightValue: "#222121", darkValue: "#dedddd" },
  { name: "Border", variable: "--border", lightValue: "#222121", darkValue: "rgba(212,212,216,0.6)" },
  { name: "Accent", variable: "--accent", lightValue: "#bfd1ff", darkValue: "#9187e8" },
  { name: "Primary Foreground", variable: "--primary-foreground", lightValue: "#f6f4f0", darkValue: "#222121" },
  { name: "Secondary", variable: "--secondary", lightValue: "#eae9e6", darkValue: "#f6f4f0" },
];

const terminalColors: ColorSwatch[] = [
  { name: "Terminal Blue", variable: "--terminal-blue", lightValue: "#5063d8", darkValue: "#5063d8" },
  { name: "Terminal Green", variable: "--terminal-green", lightValue: "#2ba08a", darkValue: "#2ba08a" },
  { name: "Terminal Haze", variable: "--terminal-haze", lightValue: "#a98db6", darkValue: "#a98db6" },
  { name: "Terminal Deep Water", variable: "--terminal-deep-water", lightValue: "#8a94d4", darkValue: "#8a94d4" },
  { name: "API Status OK", variable: "--api-status-ok", lightValue: "#63ffa2", darkValue: "#63ffa2" },
];

function ColorSwatchCard({ color, theme }: { color: ColorSwatch; theme: "light" | "dark" }) {
  const [copied, setCopied] = useState(false);
  const value = theme === "light" ? color.lightValue : color.darkValue;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      onClick={handleCopy}
      className="flex flex-col border border-border text-left group transition-colors hover:bg-muted"
      data-track-event="asset_download"
      data-track-label={`color_copy_${color.variable}`}
      data-track-section="brand_kit_colors"
    >
      <div
        className="w-full h-20 border-b border-border"
        style={{ backgroundColor: value }}
      />
      <div className="p-4 flex flex-col gap-1">
        <span className="eyebrow-sm">{color.name}</span>
        <code className="text-sm text-muted-foreground font-mono">
          {color.variable}
        </code>
        <span className="text-sm text-muted-foreground">
          {copied ? "Copied!" : value}
        </span>
      </div>
    </button>
  );
}

export default function ColorsSection() {
  return (
    <section id="colors">
      <SectionHeader
        eyebrow="Colors"
        text="Color Palette"
        as="h2"
        size="h3"
        center={false}
      />

      {/* Light Theme */}
      <div className="mt-10 lg:mt-12">
        <p className="eyebrow-sm text-muted-foreground mb-6">Light Theme</p>
        <div className="full-bleed grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
          {primaryColors.map((color) => (
            <ColorSwatchCard key={`light-${color.variable}`} color={color} theme="light" />
          ))}
        </div>
      </div>

      {/* Dark Theme */}
      <div className="mt-12 lg:mt-16">
        <p className="eyebrow-sm text-muted-foreground mb-6">Dark Theme</p>
        <div className="full-bleed grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
          {primaryColors.map((color) => (
            <ColorSwatchCard key={`dark-${color.variable}`} color={color} theme="dark" />
          ))}
        </div>
      </div>

      {/* Terminal / Brand Colors */}
      <div className="mt-12 lg:mt-16">
        <p className="eyebrow-sm text-muted-foreground mb-6">Brand & Terminal Colors</p>
        <div className="full-bleed grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
          {terminalColors.map((color) => (
            <ColorSwatchCard key={`term-${color.variable}`} color={color} theme="light" />
          ))}
        </div>
      </div>
    </section>
  );
}
```

Key details:
- Click any swatch to copy the hex value to clipboard
- "Copied!" feedback text replaces the hex for 1.5s
- Three groups: Light Theme, Dark Theme, Brand/Terminal
- `full-bleed` grid, `border border-border` on each swatch
- Swatch renders actual color via `style={{ backgroundColor: value }}`
- No rounded corners

**Step 2: Verify colors render and copy works**

```bash
bun run dev
```
Confirm swatches render correct colors, clicking copies hex value, "Copied!" feedback appears.

**Step 3: Commit**

```bash
git add src/components/brand-kit/ColorsSection.tsx
git commit -m "feat: implement ColorsSection with click-to-copy swatches"
```

---

### Task 8: Build SpacingSection

**Files:**
- Modify: `src/components/brand-kit/SpacingSection.tsx`

**Step 1: Implement the spacing section**

Server component — pure reference content.

```tsx
import SectionHeader from "@/components/section-header";

const spacingBreakpoints = [
  { breakpoint: "Mobile (<768px)", sectionPx: "0.75rem (12px)", innerPx: "0.75rem (12px)", verticalPy: "py-10 (2.5rem)" },
  { breakpoint: "Tablet (768px+)", sectionPx: "1.25rem (20px)", innerPx: "1.25rem (20px)", verticalPy: "py-13 (3.25rem)" },
  { breakpoint: "Desktop (1024px+)", sectionPx: "1.875rem (30px)", innerPx: "1.875rem (30px)", verticalPy: "py-16 (4rem)" },
  { breakpoint: "Wide (1280px+)", sectionPx: "1.875rem (30px)", innerPx: "1.875rem (30px)", verticalPy: "py-20 (5rem)" },
];

const designRules = [
  {
    title: "No Rounded Corners",
    description: "The design system uses sharp corners on all cards, containers, and sections. The only exceptions are small UI primitives (pills, avatars, form inputs).",
  },
  {
    title: "Border-Only Design",
    description: "Dividers and cell boundaries use 1px solid borders with the semantic border-border color token. No shadows or gradients on structural elements.",
  },
  {
    title: "Full-Bleed Sections",
    description: "Content grids extend to viewport edges using the full-bleed utility. Inner content re-aligns using inner-padding.",
  },
  {
    title: "Semantic Colors Only",
    description: "Use CSS variable-based color tokens (bg-background, text-foreground, border-border) instead of raw Tailwind color classes.",
  },
];

export default function SpacingSection() {
  return (
    <section id="spacing">
      <SectionHeader
        eyebrow="Spacing"
        text="Spacing & Layout"
        as="h2"
        size="h3"
        center={false}
      />

      {/* Spacing table */}
      <div className="full-bleed mt-10 lg:mt-12">
        {/* Header row */}
        <div className="grid grid-cols-4 border-t border-b border-border inner-padding py-4">
          {["Breakpoint", "Section Padding", "Inner Padding", "Vertical Padding"].map(
            (header) => (
              <span key={header} className="eyebrow-sm text-muted-foreground">
                {header}
              </span>
            )
          )}
        </div>
        {/* Data rows */}
        {spacingBreakpoints.map((row) => (
          <div
            key={row.breakpoint}
            className="grid grid-cols-4 border-b border-border inner-padding py-4"
          >
            <span className="font-medium">{row.breakpoint}</span>
            <span className="text-muted-foreground font-mono text-sm">{row.sectionPx}</span>
            <span className="text-muted-foreground font-mono text-sm">{row.innerPx}</span>
            <span className="text-muted-foreground font-mono text-sm">{row.verticalPy}</span>
          </div>
        ))}
      </div>

      {/* Design rules */}
      <div className="mt-16 lg:mt-20">
        <p className="eyebrow-sm text-muted-foreground mb-8">Design Rules</p>
        <div className="full-bleed grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
          {designRules.map((rule, i) => (
            <div
              key={i}
              className="border-t border-b border-border inner-padding py-8 flex flex-col gap-3"
            >
              <p className="eyebrow-sm">[{String(i + 1).padStart(2, "0")}]</p>
              <p className="font-medium">{rule.title}</p>
              <p className="text-muted-foreground text-sm">{rule.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

Key details:
- Spacing values in a table/grid with `full-bleed`
- 4-column grid for breakpoint data
- Design rules use the Stats.tsx `[01]` pattern
- `font-mono` (Supply) for the spacing values

**Step 2: Verify spacing section renders**

```bash
bun run dev
```
Confirm the table displays correctly at all breakpoints.

**Step 3: Commit**

```bash
git add src/components/brand-kit/SpacingSection.tsx
git commit -m "feat: implement SpacingSection with breakpoint table and design rules"
```

---

### Task 9: Build BackgroundsSection

**Files:**
- Modify: `src/components/brand-kit/BackgroundsSection.tsx`

**Step 1: Implement the backgrounds section**

Client component for download buttons.

```tsx
"use client";

import Image from "next/image";
import SectionHeader from "@/components/section-header";
import { Download } from "lucide-react";

interface BgImage {
  src: string;
  label: string;
}

const backgroundGroups: { title: string; images: BgImage[] }[] = [
  {
    title: "General",
    images: [
      { src: "/img/backgrounds/bg-01.webp", label: "bg-01" },
      { src: "/img/backgrounds/bg-02.webp", label: "bg-02" },
      { src: "/img/backgrounds/bg-03.webp", label: "bg-03" },
      { src: "/img/backgrounds/bg-04.webp", label: "bg-04" },
      { src: "/img/backgrounds/bg-05.webp", label: "bg-05" },
      { src: "/img/backgrounds/bg-06.webp", label: "bg-06" },
      { src: "/img/backgrounds/bg-07.webp", label: "bg-07" },
      { src: "/img/backgrounds/bg-08.webp", label: "bg-08" },
      { src: "/img/backgrounds/bg-09.webp", label: "bg-09" },
      { src: "/img/backgrounds/bg-10.webp", label: "bg-10" },
      { src: "/img/backgrounds/bg-11.webp", label: "bg-11" },
      { src: "/img/backgrounds/bg-12.webp", label: "bg-12" },
      { src: "/img/backgrounds/bg-13.webp", label: "bg-13" },
      { src: "/img/backgrounds/bg-14.webp", label: "bg-14" },
      { src: "/img/backgrounds/bg-15.webp", label: "bg-15" },
      { src: "/img/backgrounds/bg-16.webp", label: "bg-16" },
      { src: "/img/backgrounds/bg-17.webp", label: "bg-17" },
    ],
  },
  {
    title: "Chat & Terminal",
    images: [
      { src: "/img/backgrounds/bg-chat.webp", label: "bg-chat" },
      { src: "/img/backgrounds/bg-chat-dark.webp", label: "bg-chat-dark" },
      { src: "/img/backgrounds/bg-terminal.webp", label: "bg-terminal" },
      { src: "/img/backgrounds/bg-terminal-dark.webp", label: "bg-terminal-dark" },
    ],
  },
  {
    title: "Carousel",
    images: [
      { src: "/img/backgrounds/bg-carousel-1.webp", label: "bg-carousel-1" },
      { src: "/img/backgrounds/bg-carousel-2.webp", label: "bg-carousel-2" },
      { src: "/img/backgrounds/bg-carousel-3.webp", label: "bg-carousel-3" },
    ],
  },
  {
    title: "Use Cases",
    images: [
      { src: "/img/backgrounds/bg-use-case-1.webp", label: "bg-use-case-1" },
      { src: "/img/backgrounds/bg-use-case-2.webp", label: "bg-use-case-2" },
      { src: "/img/backgrounds/bg-use-case-3.webp", label: "bg-use-case-3" },
    ],
  },
];

function downloadImage(src: string, filename: string) {
  const a = document.createElement("a");
  a.href = src;
  a.download = filename;
  a.click();
}

export default function BackgroundsSection() {
  return (
    <section id="backgrounds">
      <SectionHeader
        eyebrow="Backgrounds"
        text="Background Textures"
        as="h2"
        size="h3"
        center={false}
      />

      {backgroundGroups.map((group) => (
        <div key={group.title} className="mt-10 lg:mt-12">
          <p className="eyebrow-sm text-muted-foreground mb-6">{group.title}</p>
          <div className="full-bleed grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {group.images.map((image) => (
              <div
                key={image.label}
                className="border border-border group relative overflow-hidden"
              >
                <div className="aspect-video relative">
                  <Image
                    src={image.src}
                    alt={image.label}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
                <div className="flex items-center justify-between inner-padding py-3 border-t border-border">
                  <span className="eyebrow-sm">{image.label}</span>
                  <button
                    onClick={() =>
                      downloadImage(image.src, `${image.label}.webp`)
                    }
                    className="p-2 border border-border opacity-60 hover:opacity-100 transition-opacity"
                    aria-label={`Download ${image.label}`}
                    data-track-event="asset_download"
                    data-track-label={`bg_${image.label}`}
                    data-track-section="brand_kit_backgrounds"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
```

Key details:
- Grouped by category with `eyebrow-sm` group titles
- 3-column grid with `aspect-video` image previews using `next/image` `fill`
- Download button per thumbnail
- `full-bleed` grid, `border border-border` cells
- No rounded corners

**Step 2: Verify backgrounds render with thumbnails**

```bash
bun run dev
```
Confirm thumbnails load, downloads work, grid is responsive.

**Step 3: Commit**

```bash
git add src/components/brand-kit/BackgroundsSection.tsx
git commit -m "feat: implement BackgroundsSection with grouped thumbnails and downloads"
```

---

### Task 10: Polish and final verification

**Files:**
- Modify: Various brand-kit components (minor tweaks)

**Step 1: Verify dark mode**

```bash
bun run dev
```
Toggle dark mode on the brand kit page. Verify:
- Hero text colors flip correctly
- Logo section backgrounds show correct contrast
- Color swatches are readable in both modes
- Sticky nav has correct background
- All borders use `border-border`

**Step 2: Verify mobile responsiveness**

Open dev tools, test at 375px, 768px, 1024px, 1280px widths. Verify:
- Grids collapse to 1 column on mobile
- Sticky nav scrolls horizontally on small screens
- Logo cards stack vertically
- Spacing table is readable (may need horizontal scroll wrapper on mobile)

**Step 3: Fix the spacing table for mobile**

The 4-column grid won't work on mobile. Wrap it in an overflow-x-auto container and set `min-w-[600px]` on the grid:

```tsx
<div className="full-bleed mt-10 lg:mt-12 overflow-x-auto">
  <div className="min-w-[600px]">
    {/* grid rows */}
  </div>
</div>
```

**Step 4: Run the build**

```bash
bun run build 2>&1 | tail -30
```
Expected: Build succeeds with no errors.

**Step 5: Run linter**

```bash
bun lint 2>&1 | tail -20
```
Expected: No lint errors in brand-kit files.

**Step 6: Run existing tests to check for regressions**

```bash
bun run test 2>&1 | tail -30
```
Expected: All existing tests pass.

**Step 7: Final commit**

```bash
git add -A
git commit -m "feat: polish brand-kit page - dark mode, responsive, mobile fixes"
```

---

### Task 11: Update architecture.md

**Files:**
- Modify: `architecture.md`

**Step 1: Add brand-kit route to the architecture doc**

Add `/brand-kit` to the routes section and mention the `src/components/brand-kit/` directory in the component structure.

**Step 2: Commit**

```bash
git add architecture.md
git commit -m "docs: add brand-kit page to architecture documentation"
```
