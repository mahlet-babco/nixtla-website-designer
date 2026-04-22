import SectionHeader from "@/shared/components/section-header/section-header";
import type { ReactNode } from "react";
import type { HeadingLevel } from "@/shared/components/section-header/section-header";

interface FeaturesGridProps<T> {
  /** SectionHeader props */
  eyebrow?: string;
  title: string;
  as?: HeadingLevel;
  size?: HeadingLevel;
  /** Data items to render */
  items: T[];
  /** Unique key extractor */
  keyExtractor: (item: T, index: number) => string;
  /** Render each item */
  renderItem: (item: T, index: number) => ReactNode;
  /** Grid columns (default: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3") */
  cols?: string;
  /** Spacing className between header and grid (default: "module__spacing-top") */
  spacing?: string;
  /** Row gap between grid items (default: "gap-y-16") */
  gap?: string;
  /** Optional content rendered between header and grid (e.g. filter toolbar) */
  toolbar?: ReactNode;
}

export default function FeaturesGrid<T>({
  eyebrow,
  title,
  as = "h1",
  size = "h2",
  items,
  keyExtractor,
  renderItem,
  cols = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  spacing = "module__spacing-top",
  gap = "gap-y-16",
  toolbar,
}: FeaturesGridProps<T>) {
  return (
    <section>
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        as={as}
        size={size}
        center={false}
      />
      <div className={spacing}>
        {toolbar}
        <div className={`grid ${cols} ${gap}`}>
          {items.map((item, index) => (
            <div key={keyExtractor(item, index)} className="grid">{renderItem(item, index)}</div>
          ))}
        </div>
      </div>
    </section>
  );
}
