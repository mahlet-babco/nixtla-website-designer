"use client";

import SectionHeader from "@/shared/components/section-header/section-header";
import { FeatureTabs } from "@/shared/components/feature-tabs/feature-tabs";
import type { FeatureTabItem } from "@/shared/components/feature-tabs/feature-tabs";
import type { HeadingLevel } from "@/shared/components/section-header/section-header";
import type { ReactNode } from "react";

interface FeaturesSplitProps<T extends FeatureTabItem> {
  /** SectionHeader props */
  eyebrow?: string;
  title: string;
  description?: string;
  as?: HeadingLevel;
  descriptionClassName?: string;
  /** Tab items — must include at least id, title, description */
  items: T[];
  /** Render function for the right panel — receives the full typed active item */
  children: (activeItem: T) => ReactNode;
  /** Root grid className passed to FeatureTabs */
  className?: string;
  /** Right panel className */
  contentClassName?: string;
  /** Background image URL for right panel */
  backgroundImage?: string;
}

export default function FeaturesSplit<T extends FeatureTabItem>({
  eyebrow,
  title,
  description,
  as = "h3",
  descriptionClassName,
  items,
  children,
  className,
  contentClassName,
  backgroundImage,
}: FeaturesSplitProps<T>) {
  return (
    <div className="features-split__wrapper">
      <FeatureTabs
        items={items}
        className={className}
        contentClassName={contentClassName}
        backgroundImage={backgroundImage}
        header={
          <SectionHeader
            eyebrow={eyebrow}
            title={title}
            description={description}
            as={as}
            center={false}
            descriptionClassName={descriptionClassName}
          />
        }
      >
        {(activeItem) => {
          const fullItem =
            items.find((i) => i.id === activeItem.id) ?? items[0];
          return children(fullItem);
        }}
      </FeatureTabs>
    </div>
  );
}
