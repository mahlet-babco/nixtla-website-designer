import SectionHeader from "@/shared/components/section-header/section-header";
import {
  FeatureList,
  FeatureItem,
} from "@/shared/components/feature-list/feature-list";
import type { FeatureListVariant } from "@/shared/components/feature-list/feature-list";
import type { HeadingLevel } from "@/shared/components/section-header/section-header";
import type { ReactNode } from "react";

export interface FeaturesDetailItem {
  title: string;
  description?: string;
  bullets?: string[];
}

interface FeaturesDetailProps {
  eyebrow?: string;
  title: string;
  description?: string | ReactNode;
  as?: HeadingLevel;
  titleClassName?: string;
  descriptionClassName?: string;
  variant?: FeatureListVariant;
  columns?: number;
  media?: ReactNode;
  items: FeaturesDetailItem[];
}

export default function FeaturesDetail({
  eyebrow,
  title,
  description,
  as = "h3",
  titleClassName,
  descriptionClassName,
  variant = "default",
  columns = 1,
  media,
  items,
}: FeaturesDetailProps) {
  return (
    <section>
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        as={as}
        center={false}
        titleClassName={titleClassName}
        descriptionClassName={descriptionClassName}
      />
      <div className="features-detail__content">
        <FeatureList variant={variant} columns={columns} media={media}>
          {items.map((item, index) => (
            <FeatureItem
              key={index}
              title={item.title}
              description={item.description}
              bullets={item.bullets}
            />
          ))}
        </FeatureList>
      </div>
    </section>
  );
}
