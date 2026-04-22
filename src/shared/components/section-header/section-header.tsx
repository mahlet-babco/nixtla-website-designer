"use client";

import { cn } from "@/shared/lib/utils";
import { motion } from "motion/react";
import type { ReactNode } from "react";

/** Semantic heading levels available for `as` and `size` props */
export type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5";

/** Eyebrow size variants: "small" (0.84rem) or "base" (1rem) */
export type EyebrowSize = "small" | "base";

/**
 * SectionHeader — Reusable section header: eyebrow + title + optional description + children.
 *
 * Content tiers (all optional, render only when provided):
 *   1. Eyebrow — small uppercase label (Supply font via `eyebrow-sm`)
 *   2. Title — semantic HTML heading (`as`) with decoupled visual size (`size`)
 *   3. Description — paragraph below the title
 *
 * Extra content (CTA buttons, spacers) can be appended via `children`.
 *
 * @example Minimal
 * <SectionHeader eyebrow="Label" title="Section title" />
 *
 * @example Animated (whileInView fade-in per element)
 * <SectionHeader eyebrow="Features" title="Capabilities." animated />
 *
 * @example Full pattern
 * <SectionHeader
 *   eyebrow="Deployment Options"
 *   title="Deploy anywhere, your way"
 *   description="Choose the option that fits your needs."
 *   as="h3"
 *   center={false}
 * />
 */
interface SectionHeaderProps {
  /**
   * Small label above the title.
   * - **string** → wrapped with eyebrow styling (eyebrow-sm/eyebrow class, respects eyebrowSize/eyebrowClassName)
   * - **ReactNode** → rendered as-is without wrapper (bring your own styling, e.g. Breadcrumb)
   */
  eyebrow?: string | ReactNode;
  /** Eyebrow size variant: "small" (0.84rem) or "base" (1rem). Default: "small" */
  eyebrowSize?: EyebrowSize;
  /** Additional className for the eyebrow element only */
  eyebrowClassName?: string;
  /** Main heading text — the section title. Accepts string or ReactNode for rich content */
  title?: string | ReactNode;
  /** Paragraph below the title — accepts string or ReactNode */
  description?: string | ReactNode;
  /** Center-align all content (default: true) */
  center?: boolean;
  /** Semantic heading tag to render: h1–h5 (default: "h2") */
  as?: HeadingLevel;
  /** Visual size class — decoupled from semantic tag (default: matches `as`) */
  size?: HeadingLevel;
  /** Applied to eyebrow AND title for shared style overrides (e.g. color) */
  className?: string;
  /** Additional className for the description paragraph only */
  descriptionClassName?: string;
  /** Additional className for the heading element only */
  titleClassName?: string;
  /** Enable whileInView fade-in animation per element (default: false) */
  animated?: boolean;
  /** Content rendered after title + description (buttons, spacers, etc.) */
  children?: ReactNode;
}

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
} as const;

/** Wraps children in motion.div with fade-in when animated, otherwise renders as-is */
function Animate({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  if (!enabled) return <>{children}</>;
  return <motion.div {...fadeIn}>{children}</motion.div>;
}

export default function SectionHeader({
  eyebrow,
  eyebrowSize = "small",
  eyebrowClassName,
  title,
  description,
  center = true,
  as = "h2",
  size,
  className = "",
  descriptionClassName,
  titleClassName,
  animated = false,
  children,
}: SectionHeaderProps) {
  /* Map heading level → typography utility class (defined in globals.css) */
  const sizeClasses: Record<HeadingLevel, string> = {
    h1: "text-h1",
    h2: "text-h2",
    h3: "text-h3",
    h4: "text-h4",
    h5: "text-h5",
  };

  const HeadingTag = as as keyof typeof sizeClasses;

  /* `size` overrides the visual size; falls back to `as` for 1:1 semantic/visual match */
  const headingClass = sizeClasses[size ?? as];

  return (
    <div className={center ? "text-center" : "text-left"}>
      {/* ── Eyebrow — string: wrapped with eyebrow styling; ReactNode: rendered as-is ── */}
      {eyebrow && (
        <Animate enabled={animated}>
          {typeof eyebrow === "string" ? (
            <div
              className={cn(
                "inline-block max-w-lg text-ink-muted",
                eyebrowSize === "base" ? "eyebrow" : "eyebrow-sm",
                className,
                eyebrowClassName
              )}
            >
              <span dangerouslySetInnerHTML={{ __html: eyebrow }} />
            </div>
          ) : (
            eyebrow
          )}
        </Animate>
      )}

      {/* ── Title — semantic tag via `as`, visual size via `size` ── */}
      {title && (
        <Animate enabled={animated}>
          <HeadingTag
            className={cn(
              "block",
              headingClass,
              className,
              eyebrow && "pt-7",
              titleClassName
            )}
          >
            {title}
          </HeadingTag>
        </Animate>
      )}

      {/* ── Description — optional paragraph below the title ── */}
      {description && (
        <Animate enabled={animated}>
          <p className={cn("pt-7", descriptionClassName)}>{description}</p>
        </Animate>
      )}

      {/* ── Children — arbitrary content (buttons, spacers, badges, etc.) ── */}
      {children && (
        <div className="pt-7">
          <Animate enabled={animated}>{children}</Animate>
        </div>
      )}
    </div>
  );
}
