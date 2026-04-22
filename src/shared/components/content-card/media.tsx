/**
 * ContentCardMedia — Visual/hero area of a ContentCard.
 *
 * Renders the top visual section of a card. Supports three rendering modes
 * controlled by boolean props:
 *
 * 1. `showGridLines + showBlurBox` — GridLines wrapper + BlurBox inner frame.
 *    Used by blog and education cards for the editorial image treatment.
 *
 * 2. `showBlurBox` only — Plain bg-cover container + centered BlurBox.
 *    Used by industries, use-cases, and trust cards for icon display.
 *
 * 3. Neither — Plain bg-cover container with children centered.
 *    Used by success stories for logo overlays on colored backgrounds.
 *
 * GridLines are hardcoded to variant="blog" with standard hLines/vLines offsets
 * since all current usages share the same grid pattern.
 *
 * @see GridLines — src/components/home/GridLines.tsx
 * @see BlurBox  — src/components/home/BlurBox.tsx
 *
 * @example Icon on background (industries)
 * <ContentCardMedia image="/img/bg.webp" showBlurBox>
 *   <div className="w-24 h-24 ..."><Image ... /></div>
 * </ContentCardMedia>
 *
 * @example Editorial image (blog)
 * <ContentCardMedia image="/img/bg.webp" showGridLines gridLinesId="blog-0" showBlurBox>
 *   <Image src="..." alt="..." fill className="object-cover" />
 * </ContentCardMedia>
 *
 * @example Logo overlay (success stories)
 * <ContentCardMedia image="/img/bg.webp">
 *   <Image src="..." alt="logo" className="absolute ..." />
 * </ContentCardMedia>
 */

import { cn } from "@/shared/lib/utils";
import type { ReactNode, CSSProperties } from "react";
import GridLines from "../grid-lines/grid-lines";
import BlurBox from "../blur-box/blur-box";

interface ContentCardMediaProps {
  /** Background image URL — set as CSS backgroundImage */
  image?: string;
  /** Tailwind height class for the container (default: "h-[360px]") */
  height?: string;
  /** Extra inline styles (merged after backgroundImage) */
  style?: CSSProperties;
  /** Wrap in GridLines with blog variant (decorative grid overlay) */
  showGridLines?: boolean;
  /** Unique ID for GridLines SVG gradient defs — required when showGridLines */
  gridLinesId?: string;
  /** Wrap children in BlurBox (frosted glass frame) */
  showBlurBox?: boolean;
  /** Override BlurBox className (replaces default flex classes) */
  blurBoxClassName?: string;
  /** Inner content: <Image />, icon div, logo, etc. */
  children?: ReactNode;
}

export default function ContentCardMedia({
  image,
  height = "h-[360px]",
  style,
  showGridLines,
  gridLinesId,
  showBlurBox,
  blurBoxClassName,
  children,
}: ContentCardMediaProps) {
  const bgStyle: CSSProperties = image
    ? { backgroundImage: `url('${image}')`, ...style }
    : { ...style };

  /* ── Mode 1: GridLines + optional BlurBox (editorial cards) ── */
  if (showGridLines) {
    return (
      <GridLines
        id={gridLinesId ?? "grid"}
        variant="blog"
        hLines={["48px", "calc(100% - 48px)"]}
        vLines={["56px", "calc(100% - 56px)"]}
        className={cn(height, "bg-cover bg-center shrink-0 overflow-hidden")}
        style={bgStyle}
      >
        {showBlurBox ? (
          <BlurBox
            className={cn(
              "flex-1 flex flex-col min-h-0 overflow-hidden border-0",
              blurBoxClassName
            )}
          >
            <div className="relative flex-1 min-h-0">{children}</div>
          </BlurBox>
        ) : (
          <div className="relative flex-1 min-h-0">{children}</div>
        )}
      </GridLines>
    );
  }

  /* ── Mode 2: BlurBox only (icon cards) ── */
  if (showBlurBox) {
    return (
      <div
        className={cn(
          "relative shrink-0 flex items-center justify-center bg-cover bg-center",
          height
        )}
        style={bgStyle}
      >
        <BlurBox className={blurBoxClassName}>{children}</BlurBox>
      </div>
    );
  }

  /* ── Mode 3: Plain container (logo overlays, raw content) ── */
  return (
    <div
      className={cn(
        "relative shrink-0 flex items-center justify-center bg-cover bg-center",
        height
      )}
      style={bgStyle}
    >
      {children}
    </div>
  );
}
