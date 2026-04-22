"use client";

/**
 * CardContent — Variant-driven card that renders complete layouts from props.
 *
 * Variants:
 * - "default"   — Media(icon optional) + Title + Description + Footer
 * - "customer"  — Media(logo) + Stats + Body(html) + Footer(tags)
 * - "editorial" — Media(gridLines) + Title + Caption + Description + Footer(tags)
 *
 * Usage:
 * ```tsx
 * // Default — Industries, Use Cases, Trust
 * <CardContent
 *   href="/industries/energy"
 *   image="/bg.webp"
 *   icon="/icon.svg"
 *   title="Energy"
 *   description="Grid optimization..."
 *   actionLabel="/READ MORE+"
 * />
 *
 * // Customer — Success Stories
 * <CardContent
 *   variant="customer"
 *   href="/success-stories/lyft"
 *   image="/bg.webp"
 *   logo={{ src: "/lyft.svg", width: 200 }}
 *   stats={[{ value: "85%", text: "fewer alerts" }]}
 *   bodyContent="Lyft reduced..."
 *   actionLabel="/EXPLORE+"
 *   tags={["Transport"]}
 * />
 *
 * // Editorial — Blog, Education
 * <CardContent
 *   variant="editorial"
 *   href="/blog/post"
 *   image="/bg.webp"
 *   mediaContent={<Image fill ... />}
 *   title="Post Title"
 *   description="..."
 *   caption="Author Name"
 *   actionLabel="/EXPLORE+"
 *   tags={["Tag"]}
 * />
 * ```
 */

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import ContentCardMedia from "./media";
import type { ReactNode } from "react";

export type CardContentVariant = "default" | "customer" | "editorial";

interface CardContentProps {
  variant?: CardContentVariant;
  href?: string;
  external?: boolean;
  prefetch?: boolean;
  className?: string;
  tracking?: { event: string; label?: string; section?: string };

  /* ── Media ── */
  /** Background image URL for the media area */
  image?: string;
  /** Icon image for default variant — renders inside BlurBox */
  icon?: string;
  /** Logo config for customer variant — renders centered on bg */
  logo?: { src: string; alt?: string; width?: number };
  /** Custom media content (e.g. <Image fill /> for editorial) */
  mediaContent?: ReactNode;
  /** Media height class (default: "h-[360px]") */
  mediaHeight?: string;
  /** Unique ID for GridLines (editorial variant) */
  gridLinesId?: string;

  /* ── Content ── */
  title?: string;
  description?: string;
  /** Plain text body — takes precedence over description (customer variant) */
  bodyContent?: string;
  /** Author/metadata caption above description (editorial) */
  caption?: string;
  /** Key-value stats (customer variant) */
  stats?: { value: string; text: string }[];
  /** Max visible lines for description */
  clamp?: number;

  /* ── Footer ── */
  /** Button label (e.g. "/EXPLORE+", "/READ MORE+") */
  actionLabel?: string;
  tags?: string[];
  tagClassName?: string;
  /** When true, disables horizontal scroll in the footer (clips overflow instead) */
  inCarousel?: boolean;
}

/* ── Line clamp map ── */
const CLAMP: Record<number, string> = {
  1: "line-clamp-1",
  2: "line-clamp-2",
  3: "line-clamp-3",
  4: "line-clamp-4",
  5: "line-clamp-5",
  6: "line-clamp-6",
};

export function CardContent({
  variant = "default",
  href,
  external,
  prefetch,
  className,
  tracking,
  image,
  icon,
  logo,
  mediaContent,
  mediaHeight,
  gridLinesId,
  title,
  description,
  bodyContent,
  caption,
  stats,
  clamp,
  actionLabel,
  tags,
  tagClassName,
  inCarousel = false,
}: CardContentProps) {
  const t = tracking
    ? {
        "data-track-event": tracking.event,
        ...(tracking.label && { "data-track-label": tracking.label }),
        ...(tracking.section && { "data-track-section": tracking.section }),
      }
    : {};

  const resolvedClamp = clamp ?? (variant === "editorial" ? 3 : 4);

  /* ── Media section ── */
  const media = (() => {
    if (variant === "editorial") {
      return (
        <ContentCardMedia
          image={image}
          height={mediaHeight}
          showGridLines
          gridLinesId={gridLinesId}
          showBlurBox
        >
          {mediaContent}
        </ContentCardMedia>
      );
    }
    if (variant === "customer") {
      return (
        <ContentCardMedia image={image} height={mediaHeight}>
          {logo && (
            <Image
              src={logo.src}
              alt={logo.alt ?? "logo"}
              width={logo.width ?? 200}
              height={100}
              className="absolute object-contain h-auto brightness-0 invert"
              style={{ width: `${logo.width ?? 200}px` }}
            />
          )}
          {mediaContent}
        </ContentCardMedia>
      );
    }
    // Default
    return (
      <ContentCardMedia image={image} height={mediaHeight} showBlurBox={!!icon}>
        {icon && (
          <div className="w-24 h-24 bg-white dark:bg-black flex items-center justify-center">
            <Image
              src={icon}
              width={80}
              height={80}
              alt={title ?? ""}
              className="w-16 h-16 object-contain dark:invert"
            />
          </div>
        )}
        {mediaContent}
      </ContentCardMedia>
    );
  })();

  /* ── Stats (customer only) ── */
  const statsSection =
    variant === "customer" && stats?.length ? (
      <div className="border-t border-border mt-10">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="flex items-baseline gap-2 py-5 border-b border-border min-w-0"
          >
            <span className="card__result shrink-0">{stat.value}</span>
            <span className="card__caption truncate pr-6">{stat.text}</span>
          </div>
        ))}
      </div>
    ) : null;

  /* ── Body section ── */
  const body = (() => {
    if (variant === "customer") {
      return (
        <div className="flex flex-col pt-9 pr-8">
          {bodyContent && (
            <p className={cn("card__body", CLAMP[resolvedClamp])}>
              {bodyContent}
            </p>
          )}
          {!bodyContent && description && (
            <p className={cn("card__body", CLAMP[resolvedClamp])}>
              {description}
            </p>
          )}
        </div>
      );
    }
    if (variant === "editorial") {
      return (
        <div className="flex-1 flex flex-col pt-2 lg:pt-6">
          {title && (
            <h4 className="card__title my-6 pl-2 pr-7.5 line-clamp-3">
              {title}
            </h4>
          )}
          {caption && <p className="eyebrow-sm pl-2 pb-2">{caption}</p>}
          {description && (
            <p className={cn("card__body pl-2 pr-7.5", CLAMP[resolvedClamp])}>
              {description}
            </p>
          )}
        </div>
      );
    }
    // Default
    return (
      <div className="flex-1 flex flex-col pt-10 pr-7.5">
        {title && <h4 className="card__title">{title}</h4>}
        {description && (
          <p className={cn("card__body mt-8", CLAMP[resolvedClamp])}>
            {description}
          </p>
        )}
      </div>
    );
  })();

  /* ── Footer section ── */
  const footer = (() => {
    if (!actionLabel && !tags?.length) return null;

    const footerClass = cn(
      "card__footer pr-7",
      variant === "editorial" && "card__footer--editorial",
      variant === "customer" && "card__footer--customer",
      inCarousel && "card__footer--carousel"
    );
    const actionClass = cn(
      "card__action",
      variant === "editorial"
        ? "card__action--editorial"
        : "card__action--default"
    );
    const tagClass =
      tagClassName ?? (variant === "editorial" ? "card__tag--editorial" : "");

    return (
      <div className="card__footer-wrapper">
        <div className={footerClass}>
          {actionLabel && (
            <Button size="sm" className={actionClass}>
              {actionLabel}
            </Button>
          )}
          {tags?.map((tag) => (
            <Badge key={tag} variant="secondary" className={tagClass}>
              {tag}
            </Badge>
          ))}
        </div>
      </div>
    );
  })();

  /* ── Assemble card ── */
  const content = (
    <>
      {media}
      {statsSection}
      {body}
      {footer}
    </>
  );

  const classes = cn(
    "flex flex-col overflow-hidden",
    href && "card--link",
    className
  );

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        {...(prefetch !== undefined && { prefetch })}
        {...t}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={classes} {...t}>
      {content}
    </div>
  );
}
