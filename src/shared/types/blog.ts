import type { BlogChartConfig, MultipleChartConfig } from "./charts";

export interface BlogPost {
  title: string;
  description: string;
  content: string;
  seo_title?: string;
  image?: string;
  publication_date: string;
  publicationDate?: string;
  author_name?: string;
  author_image?: string;
  author_position?: string;
  readTimeMinutes?: number;
  slug?: string;
  charts?: Record<string, BlogChartConfig>;
  chartMultiples?: Record<string, MultipleChartConfig>;
  [key: string]: unknown;
}
