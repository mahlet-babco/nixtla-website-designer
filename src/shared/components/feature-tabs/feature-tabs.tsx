"use client";

/**
 * FeatureTabs — Reusable split-panel layout with tab buttons + content area.
 *
 * ┌───────────────────────────────────────────────────────────────┐
 * │ FeatureTabs (root — full-bleed grid)                         │
 * │ ├── Left panel                                               │
 * │ │   ├── header (optional — e.g. SectionHeader)               │
 * │ │   └── Tab buttons (title + description, active state)      │
 * │ └── Right panel (background image + render prop content)     │
 * └───────────────────────────────────────────────────────────────┘
 *
 * Usage:
 * ```tsx
 * <FeatureTabs
 *   items={[{ id: "cloud", title: "Cloud", description: "..." }]}
 *   header={<SectionHeader ... />}
 * >
 *   {(activeItem) => <MyContent item={activeItem} />}
 * </FeatureTabs>
 * ```
 */

import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import type { ReactNode } from "react";

export interface FeatureTabItem {
  id: string;
  title: string;
  description: string;
}

interface FeatureTabsProps {
  /** Tab items with id, title, and description */
  items: FeatureTabItem[];
  /** Initial active tab id (defaults to first item) */
  defaultItem?: string;
  /** Content rendered above the tab buttons in the left panel */
  header?: ReactNode;
  /** Render function for right panel — receives the active item */
  children: (activeItem: FeatureTabItem) => ReactNode;
  /** Root grid className */
  className?: string;
  /** Right panel className (e.g. min-height overrides) */
  contentClassName?: string;
  /** Background image URL for right panel */
  backgroundImage?: string;
}

export function FeatureTabs({
  items,
  defaultItem,
  header,
  children,
  className,
  contentClassName,
  backgroundImage = "/img/backgrounds/bg-chat.webp",
}: FeatureTabsProps) {
  const [activeId, setActiveId] = useState(defaultItem ?? items[0]?.id);
  const activeItem = items.find((i) => i.id === activeId) ?? items[0];

  return (
    <div
      className={cn(
        "lg:full-bleed lg:border-border lg:border-b grid grid-cols-1 lg:grid-cols-[460px_1fr]",
        className
      )}
    >
      {/* ── Left panel ── */}
      <div className="flex flex-col justify-between">
        {header && (
          <div className="lg:inner-padding lg:pt-10 pb-10">{header}</div>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-1 lg:px-0! mt-auto">
          {items.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveId(item.id)}
                data-track-event="feature_tab_click"
                data-track-label={item.id}
                className={cn(
                  "group text-left inner-padding py-6 transition-colors duration-200 cursor-pointer",
                  isActive ? "bg-surface" : "hover:bg-hover"
                )}
              >
                <h4
                  className={cn("transition-opacity duration-200 capitalize")}
                >
                  {item.title}
                </h4>
                <p
                  className={cn(
                    "text-sm transition-opacity duration-200 font-sans first-letter:uppercase lowercase pt-4",
                    isActive
                      ? "opacity-100 text-ink"
                      : "opacity-60 group-hover:opacity-90 text-ink"
                  )}
                >
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Right panel ── */}
      <div
        className={cn(
          "relative mt-10 lg:mt-0 bg-cover bg-center transition-all duration-500 min-h-[360px] md:min-h-[580px]",
          contentClassName
        )}
        style={{ backgroundImage: `url('${backgroundImage}')` }}
      >
        <div className="absolute inset-0 flex items-center justify-center p-8 lg:p-14">
          {children(activeItem)}
        </div>
      </div>
    </div>
  );
}
