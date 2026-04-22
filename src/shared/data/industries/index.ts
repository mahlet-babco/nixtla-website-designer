export interface IndustryItem {
  id: string;
  title: string;
  description: string;
  /** Short description for navigation menu */
  navDescription: string;
  /** Lucide icon name for navigation menu */
  navIcon: string;
  label: string;
  href: string;
  image: string;
  icon?: string;
}

const dataIndustries: IndustryItem[] = [
  {
    id: "feature-1",
    title: "Supply Chain",
    description:
      "Predict the demand for your products and services at every SKU and location, accounting for promotions, holidays, and intermittent sales, to cut stockouts, excess inventory, and expedite costs.",
    navDescription: "Demand forecasting & inventory optimization",
    navIcon: "Package",
    label: "Logistics",
    href: "/industries/supply-chain",
    image: "/img/backgrounds/bg-use-case-1.webp",
    icon: "/img/cases/supply/supplyIcon.svg",
  },
  {
    id: "feature-4",
    title: "Energy",
    description:
      "Forecast node-level and market-wide prices, demand, and generation to optimize grid operations, battery dispatch, and trading decisions.",
    navDescription: "Grid optimization & price forecasting",
    navIcon: "Zap",
    label: "Energy",
    href: "/industries/energy",
    image: "/img/backgrounds/bg-use-case-3.webp",
    icon: "/img/cases/energy/energyIcon.svg",
  },
  {
    id: "feature-3",
    title: "Financial Markets",
    description:
      "Forecast financial markets prices, volumes, and correlations to optimize trading decisions.",
    navDescription: "Market analysis & risk management",
    navIcon: "DollarSign",
    label: "Financial Markets",
    href: "/industries/financial-markets",
    image: "/img/backgrounds/bg-use-case-2.webp",
    icon: "/img/cases/financial/financialIcon.svg",
  },
];

export default dataIndustries;

// ── Case study data (keyed by slug) ──
export { default as supplyChainData } from "./supply-chain";
export { default as energyData } from "./energy";
export { default as financialMarketsData } from "./financial-markets";
export type { IndustryCaseStudy } from "./types";

import supplyChain from "./supply-chain";
import energy from "./energy";
import financialMarkets from "./financial-markets";
import type { IndustryCaseStudy } from "./types";

export const industryCaseStudies: Record<string, IndustryCaseStudy> = {
  "supply-chain": supplyChain,
  energy: energy,
  "financial-markets": financialMarkets,
};
