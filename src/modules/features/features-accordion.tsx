import SectionHeader from "@/shared/components/section-header/section-header";
import { ExpandableList } from "@/shared/components/expandable-list/expandable-list";
import type { ExpandableListItem } from "@/shared/components/expandable-list/expandable-list";
import type { HeadingLevel } from "@/shared/components/section-header/section-header";

interface FeaturesAccordionProps {
  eyebrow?: string;
  title: string;
  description?: string;
  as?: HeadingLevel;
  descriptionClassName?: string;
  titleClassName?: string;
  animated?: boolean;
  items: ExpandableListItem[];
  /** Spacing className between header and list (default: "module__spacing-top") */
  spacing?: string;
}

export default function FeaturesAccordion({
  eyebrow,
  title,
  description,
  as = "h3",
  descriptionClassName,
  titleClassName,
  animated,
  items,
  spacing = "module__spacing-top",
}: FeaturesAccordionProps) {
  return (
    <section>
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        as={as}
        center={false}
        descriptionClassName={descriptionClassName}
        titleClassName={titleClassName}
        animated={animated}
      />
      <ExpandableList items={items} className={spacing} />
    </section>
  );
}
