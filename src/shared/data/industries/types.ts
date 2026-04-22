import type { BreadcrumbPath } from "@/shared/components/breadcrumbs/breadcrumbs";
import type { StatsType } from "@/shared/types/stats-type";
import type { TableColumn } from "@/shared/components/table/table";

/** Complete data shape for an industry case study page */
export interface IndustryCaseStudy {
  metadata: {
    title: string;
    description: string;
    slug: string;
    canonical: string;
    ogTitle: string;
    ogDescription: string;
    ogUrl: string;
    ogImage: string;
  };
  hero: {
    breadcrumbs: BreadcrumbPath[];
    title: string;
    description: string;
    image: string;
    imageAlt: string;
    stats: StatsType[];
  };
  sidebar: SidebarField[];
  intro: {
    summary: string;
    blocks: { label: string; text: string }[];
  };
  /** Content sections rendered as prose blocks */
  sections: IndustrySection[];
  /** Comparison table: TimeGPT vs alternatives */
  comparisonTable: {
    columns: TableColumn[];
    rows: Record<string, string>[];
  };
  /** Trusted companies table */
  companiesTable: {
    title: string;
    description: string;
    columns: TableColumn[];
    rows: Record<string, string>[];
  };
}

export interface IndustrySection {
  id: string;
  title: string;
  /** HTML strings rendered with dangerouslySetInnerHTML */
  paragraphs: string[];
  image?: {
    src: string;
    alt: string;
  };
  /** Numbered pain-point bullets */
  bullets?: IndustryBullet[];
  /** Value proposition outcomes subtitle */
  outcomesTitle?: string;
  /** Value proposition outcomes list (HTML strings with <strong>) */
  outcomes?: string[];
}

export interface IndustryBullet {
  n: string;
  title: string;
  body: string;
}

export interface SidebarField {
  label: string;
  value: string;
}
