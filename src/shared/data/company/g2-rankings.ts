import type { FeatureTabItem } from "@/shared/components/feature-tabs/feature-tabs";

export interface G2RankingItem extends FeatureTabItem {
  iframe: {
    src: string;
    id: string;
    title: string;
  };
}

export const dataG2Rankings: G2RankingItem[] = [
  {
    id: "predictive-analytics",
    title: "Predictive Analytics",
    description: "Recognized as High Performer in Predictive Analytics.",
    iframe: {
      src: "https://www.g2.com/reports/278e275a-9c55-4786-b3e4-a328d2ed0a9d/products/nixtla/grid.embed",
      id: "g2-crowd-widget-default",
      title: "G2 Grid for Predictive Analytics Software",
    },
  },
  {
    id: "time-series-intelligence",
    title: "Time Series Intelligence",
    description: "Recognized as Leader in Time Series Intelligence.",
    iframe: {
      src: "https://www.g2.com/categories/time-series-intelligence/grids.embed?filters%5Bcompany_segment%5D=&wid=1764257124",
      id: "g2-crowd-widget-timeseries",
      title: "G2 Grid for Time Series Intelligence Software",
    },
  },
];
