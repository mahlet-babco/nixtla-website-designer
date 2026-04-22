"use client";

/**
 * FeatureList — Compound component for numbered feature rows.
 *
 * Variants:
 * - "default"  — [index] + title, description below title
 * - "outcomes" — [index] + title left, bullets right
 * - "inline"   — [index] + title + description in a row
 */

import {
  createContext,
  useContext,
  Children,
  isValidElement,
  cloneElement,
} from "react";
import { cn } from "@/shared/lib/utils";
import type { ReactNode, ReactElement } from "react";

export type FeatureListVariant = "default" | "outcomes" | "inline";

const VariantCtx = createContext<FeatureListVariant>("default");

const GRID_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-3",
};

export function FeatureList({
  variant = "default",
  columns = 1,
  media,
  className,
  children,
}: {
  variant?: FeatureListVariant;
  columns?: number;
  media?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  const items = Children.toArray(children).filter(isValidElement);
  const indexed = items.map((child, i) =>
    cloneElement(child as ReactElement<{ _index?: number }>, { _index: i })
  );

  const listClass = cn(
    "grid",
    GRID_COLS[columns] ?? GRID_COLS[1],
    variant === "outcomes" && "feature-list--outcomes",
    variant === "inline" && "feature-list--inline",
    className
  );

  if (variant === "inline" && media) {
    return (
      <VariantCtx.Provider value={variant}>
        <div className="feature-list__media">
          {media}
          <div className={listClass}>{indexed}</div>
        </div>
      </VariantCtx.Provider>
    );
  }

  return (
    <VariantCtx.Provider value={variant}>
      <div className={listClass}>{indexed}</div>
    </VariantCtx.Provider>
  );
}

export function FeatureItem({
  title,
  description,
  bullets,
  children,
  className,
  _index = 0,
}: {
  title: string;
  description?: string;
  bullets?: string[];
  children?: ReactNode;
  className?: string;
  /** @internal — injected by FeatureList */
  _index?: number;
}) {
  const variant = useContext(VariantCtx);
  const indexLabel = `[${String(_index + 1).padStart(2, "0")}]`;

  if (variant === "outcomes") {
    return (
      <div className={cn("feature-item--outcomes", className)}>
        <div className="feature-item__row">
          <p className="feature-list__result">{indexLabel}</p>
          <p className="feature-list__title">{title}</p>
        </div>
        {bullets && bullets.length > 0 && (
          <ul className="feature-item__bullets">
            {bullets.map((point, i) => (
              <div key={i} className="flex flex-row gap-2 feature-list__bullet">
                <span>&middot;&nbsp;</span>
                <li dangerouslySetInnerHTML={{ __html: point }} />
              </div>
            ))}
          </ul>
        )}
        {children}
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <div className={cn("feature-item--inline", className)}>
        <span className="feature-list__result">{indexLabel}</span>
        <p className="feature-list__title">{title}</p>
        {description && <p className="feature-list__bullet">{description}</p>}
        {children}
      </div>
    );
  }

  return (
    <div className={cn("feature-item", className)}>
      <span className="feature-list__result">{indexLabel}</span>
      <div>
        <p className="feature-list__title">{title}</p>
        {description && <p className="feature-list__body">{description}</p>}
        {children}
      </div>
    </div>
  );
}
