# Design System Reference

> Quick reference for the Nixtla web design system. Source of truth: `src/app/globals.css`.

---

## 1. Color Tokens

### Brand / Background Variables

| CSS Variable           | Light          | Dark                    | Tailwind Class               |
| ---------------------- | -------------- | ----------------------- | ---------------------------- |
| `--background`         | `#f6f4f0`      | `#222121`               | `bg-background`              |
| `--background-2`       | `#eae9e6`      | `#272521`               | `bg-background-2`            |
| `--accent`             | `#bfd1ff`      | `#9187e8`               | `bg-accent`                  |
| `--primary`            | `#222121`      | `#dedddd`               | `bg-primary`, `text-primary` |
| `--primary-foreground` | `#f6f4f0`      | `#222121`               | `text-primary-foreground`    |
| `--secondary`          | `#eae9e6`      | `#f6f4f0`               | `bg-secondary`               |
| `--foreground`         | → `--primary`  | → `--primary`           | `text-foreground`            |
| `--border`             | `#222121`      | `rgba(212,212,216,0.6)` | `border-border`              |
| `--muted`              | oklch(0.967…)  | oklch(0.274…)           | `bg-muted`                   |
| `--muted-foreground`   | oklch(0.552…)  | oklch(0.705…)           | `text-muted-foreground`      |
| `--destructive`        | oklch(0.577…)  | oklch(0.704…)           | `text-destructive`           |
| `--card`               | `oklch(1 0 0)` | oklch(0.21…)            | `bg-card`                    |

### Terminal Colors (data visualization only)

| CSS Variable            | Value     | Tailwind Class             |
| ----------------------- | --------- | -------------------------- |
| `--terminal-blue`       | `#5063d8` | `text-terminal-blue`       |
| `--terminal-green`      | `#2ba08a` | `text-terminal-green`      |
| `--terminal-haze`       | `#a98db6` | `text-terminal-haze`       |
| `--terminal-deep-water` | `#8a94d4` | `text-terminal-deep-water` |

### Semantic Utility Classes

These MUST be used instead of raw Tailwind color classes:

| Semantic Class    | Replaces                                      | Usage                 |
| ----------------- | --------------------------------------------- | --------------------- |
| `text-success`    | `text-green-600 dark:text-green-400`          | Success states        |
| `text-error`      | `text-red-600 dark:text-red-400`              | Error states          |
| `text-warning`    | `text-yellow-700 dark:text-yellow-400`        | Warning states        |
| `bg-surface`      | `bg-white dark:bg-zinc-900`                   | Elevated surfaces     |
| `callout-info`    | `border-l-4 border-blue-500 bg-blue-50 …`     | Info callout block    |
| `callout-warning` | `border-l-4 border-yellow-500 bg-yellow-50 …` | Warning callout block |
| `callout-tip`     | `border-l-4 border-green-500 bg-green-50 …`   | Tip callout block     |
| `dot-close`       | `h-2.5 w-2.5 rounded-full bg-red-400/60`      | macOS close dot       |
| `dot-minimize`    | `h-2.5 w-2.5 rounded-full bg-yellow-400/60`   | macOS minimize dot    |
| `dot-maximize`    | `h-2.5 w-2.5 rounded-full bg-green-400/60`    | macOS maximize dot    |

> Raw Tailwind colors are only allowed in: terminal/code simulations, charts, language-specific colors, third-party brand logos.

---

## 2. Typography

### Fonts

| Font         | Variable      | Tailwind Class             | Usage                         |
| ------------ | ------------- | -------------------------- | ----------------------------- |
| NeueMontreal | `--font-sans` | `font-sans`                | Body text, headings (default) |
| Supply       | `--font-mono` | `font-mono`, `font-supply` | Buttons, eyebrow, badges      |
| DotGothic16  | —             | `font-dot-gothic`          | Decorative accent only        |

### Body

| Property       | Value            |
| -------------- | ---------------- |
| Font           | NeueMontreal 400 |
| Size           | 16px             |
| Line-height    | 130%             |
| Letter-spacing | 0.16px           |

### Headings (NeueMontreal 400, responsive)

| Tag / Class       | Mobile          | md (768px)      | lg (1024px)     | xl (1280px)    |
| ----------------- | --------------- | --------------- | --------------- | -------------- |
| `h1` / `.text-h1` | 2.625rem / 114% | 4rem / 107%     | 5rem / 102%     | 6.875rem / 92% |
| `h2` / `.text-h2` | 2.125rem / 122% | 2.75rem / 116%  | 3.125rem / 112% | —              |
| `h3` / `.text-h3` | 1.875rem / 124% | 2.125rem / 122% | 2.375rem / 118% | —              |
| `h4` / `.text-h4` | 1.75rem / 124%  | 2rem / 122%     | —               | —              |
| `h5` / `.text-h5` | 1.25rem / 79%   | —               | —               | 1.75rem / 91%  |

### Text Role Classes

| Class                 | Font         | Size       | Transform |
| --------------------- | ------------ | ---------- | --------- |
| `.eyebrow`            | Supply       | 1rem       | Uppercase |
| `.eyebrow-sm`         | Supply       | 0.84375rem | Uppercase |
| `button` (global)     | Supply       | 0.84375rem | Uppercase |
| `[data-slot="badge"]` | Supply       | —          | Uppercase |
| `.caption`            | NeueMontreal | 14px       | —         |

---

## 3. Layout Patterns

### Section Base

Every `<section>` gets these styles automatically from `globals.css`:

```
position: relative
width: 100%
padding-block: 2.5rem (md: 3.25rem, lg: 4rem, xl: 5rem)
padding-inline: var(--section-px)  [12px → 20px → 30px]
```

### Layout Utilities

| Utility                                         | CSS                                                                                      | Purpose                                          |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `inner-padding`                                 | `padding-inline: var(--inner-px)`                                                        | Standard horizontal padding (12px → 20px → 30px) |
| `full-bleed`                                    | `margin-inline: calc(-1 * var(--section-px)); width: calc(100% + 2 * var(--section-px))` | Break out of section padding                     |
| `vl-inner`                                      | Sets `--vl-left/right` to inner-padding values                                           | GridLines snap to inner padding                  |
| `vl-18` / `vl-20` / `vl-25` / `vl-28` / `vl-30` | Sets columns to percentage offsets                                                       | Wider GridLines variants                         |
| `hl-compact`                                    | `--gl-rows: 12% 1fr 12%`                                                                 | Compact horizontal grid line bounds              |
| `vlines-responsive`                             | Mobile-only inner-padding grid                                                           | Auto-responsive on small screens                 |

### GridLines Component

`src/modules/home/grid-lines.tsx` renders decorative vertical/horizontal lines. Control positions via `vl-*` and `hl-*` utilities on the parent.

---

## 4. Compound Components

Located in `src/shared/components/`. Import from `@/shared/components/`.

### SectionHeader

Eyebrow + heading + description block.

```tsx
import SectionHeader from "@/shared/components/section-header";

<SectionHeader
  eyebrow="Optional label"
  title="Section Title"
  description="Supporting description text."
  as="h2" // semantic tag: h1–h5 (default: h2)
  size="h2" // visual size override
  center={false} // center-align text
/>;
```

### ContentCard

Compound card component with sub-components:

```tsx
import ContentCard from "@/shared/components/content-card";

<ContentCard variant="standard">
  {" "}
  {/* or "editorial" (horizontal on md+) */}
  <ContentCard.Media>
    <img src="..." alt="..." />
  </ContentCard.Media>
  <ContentCard.Body>
    <ContentCard.Title>Card Title</ContentCard.Title>
    <ContentCard.Description>Supporting text.</ContentCard.Description>
  </ContentCard.Body>
  <ContentCard.Footer>
    <Button>Action</Button>
  </ContentCard.Footer>
</ContentCard>;
```

Sub-components: `ContentCard.Media`, `.Body`, `.Title`, `.Description`, `.Footer`

### SectionWrapper

Wraps any content in a `<section>` with standard padding:

```tsx
import SectionWrapper from "@/shared/components/section-wrapper";

<SectionWrapper compact={false} id="my-section">
  {/* content */}
</SectionWrapper>;
```

| Prop        | Type    | Default | Effect                                  |
| ----------- | ------- | ------- | --------------------------------------- |
| `compact`   | boolean | `false` | Reduced vertical padding (py-6 → py-10) |
| `id`        | string  | —       | Sets section anchor id                  |
| `className` | string  | —       | Additional Tailwind classes             |

---

## 5. Anti-Patterns

| Anti-Pattern                                               | Correct Approach                                                     |
| ---------------------------------------------------------- | -------------------------------------------------------------------- |
| `rounded-lg`, `rounded-md` on cards/sections               | No rounded corners — sharp edges only                                |
| `text-green-600`, `text-red-500`                           | Use `text-success`, `text-error`, `text-warning`                     |
| `bg-white dark:bg-zinc-900`                                | Use `bg-surface`                                                     |
| Raw `style={{ fontFamily: "..." }}`                        | Use `font-sans`, `font-supply`, `font-dot-gothic`                    |
| Inline styles outside charts/animations                    | Always use Tailwind classes or `globals.css` utilities               |
| `MyComponent.tsx` → PascalCase file name                   | Use kebab-case: `my-component.tsx`                                   |
| `my_component.tsx` → snake_case file name                  | Use kebab-case: `my-component.tsx`                                   |
| Hardcoded colors in new semantic contexts                  | Add a semantic utility to `globals.css @layer utilities`             |
| Building new sections without checking existing components | Browse `src/components/`, `src/modules/` for reusable patterns first |
