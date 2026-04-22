import SectionHeader from "@/shared/components/section-header/section-header";
import StatsList from "@/shared/components/stats-list/stats-list";
import type { StatsType } from "@/shared/types/stats-type";
import type { HeadingLevel } from "@/shared/components/section-header/section-header";

interface FeaturesStatsProps {
  /** SectionHeader props — all optional, omit for stats-only */
  eyebrow?: string;
  title?: string;
  as?: HeadingLevel;
  /** Stats data */
  stats: StatsType[];
  /** Grid columns (default: "grid-cols-1 md:grid-cols-3") */
  cols?: string;
  /** Show dividers between cells (default: false) */
  showDivide?: boolean;
  /** Full-bleed width (default: true) */
  fullBleed?: boolean;
  /** Show spacing around list (default: true) */
  showSpacing?: boolean;
}

export default function FeaturesStats({
  eyebrow,
  title,
  as = "h3",
  stats,
  cols = "grid-cols-1 md:grid-cols-3",
  showDivide,
  fullBleed = true,
  showSpacing = true,
}: FeaturesStatsProps) {
  const hasHeader = eyebrow || title;

  return (
    <section>
      {hasHeader && (
        <SectionHeader
          eyebrow={eyebrow}
          title={title}
          as={as}
          center={false}
          className="text-left"
        />
      )}
      <StatsList
        stats={stats}
        cols={cols}
        showDivide={showDivide}
        fullBleed={fullBleed}
        showSpacing={showSpacing}
      />
    </section>
  );
}
