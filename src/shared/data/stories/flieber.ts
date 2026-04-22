const data = {
  metadata: {
    title:
      "AI-Driven Demand Forecasting & Inventory Planning | Flieber Use Case",
    description:
      "Flieber replaces complex forecasting ensembles with Nixtla’s TimeGPT, cutting runtime from 6 hours to under 5 minutes, reducing errors by ~30%, and scaling long-horizon daily forecasts across hundreds of thousands of time series.",
    ogImage: null,
    keywords:
      "TimeGPT, demand forecasting, ecommerce forecasting, Flieber, inventory planning, supply chain, long-horizon forecasting",
    slug: "flieber",
  },
  hero: {
    heroTitle: "Long-Horizon Ecommerce Forecasting at Scale",
    heroDescription:
      "Flieber integrated Nixtla’s TimeGPT to deliver one year ahead daily demand forecasts across hundreds of thousands of series, faster, more accurate, and simpler to maintain.",
    heroImage: null,
    clientName: "Flieber",
    clientLogo: "/img/customers/logos/flieber.svg",
    clientIndustry: "Ecommerce, Supply Chain, Inventory Planning",
  },
  keyResults: {
    sectionTitle: "Key Results",
    sectionDescription:
      "Lower error, massive speedup, and scalable long-horizon forecasting",
    results: [
      {
        text: "Accuracy Improvement",
        value: "34%",
        description:
          "Average forecast error reduced by nearly 30% versus the prior solution, measured by MAE% and BIAS%.",
      },
      {
        text: "Runtime Speedup",
        value: "70× faster",
        description:
          "Cut total forecasting cycle from 6 hours to under 5 minutes end to end.",
      },
      {
        text: "",
        value: "365 days • 100Ks series",
        description:
          "Daily forecasts up to one year ahead across hundreds of thousands of time series and thousands of SKUs.",
      },
    ],
  },
  companyOverview: {
    sectionTitle: "Overview",
    backgroundImage: "/img/customers/success-stories/flieber-inventory.webp",
    subtitle:
      "Flieber is a startup focused on optimizing ecommerce planning by helping online retailers streamline inventory and supply chain operations.",
    paragraphs: [
      "Its platform integrates sales, supply, and operations data to improve forecasting, demand planning, and inventory allocation, balancing stock availability with cash flow efficiency.",
      "By leveraging AI and advanced analytics, Flieber enables brands to minimize stockouts and overstocks, reduce working capital tied in inventory, and scale profitably while maintaining customer satisfaction.",
      "Partnering with Nixtla, Flieber adopted TimeGPT to power long horizon, daily demand forecasting at scale, simplifying their stack and accelerating decision making for customers.",
    ],
    stats: [
      { label: "Forecast Horizon", value: "365 days (daily granularity)" },
      { label: "Series Coverage", value: "Hundreds of thousands" },
      { label: "SKUs & Channels", value: "Thousands across multiple channels" },
    ],
  },
  challengeSolution: {
    challengeBadge: "BUSINESS CHALLENGES",
    challengeTitle: "The Challenge",
    challengeSummary:
      "Plan inventory months in advance with long supplier lead times, while handling sparse series, seasonal shocks (BFCM, Prime Day), and new-product cold starts at extreme scale.",
    challengePoints: [
      "Sparse time series from slow moving products and short histories for new releases.",
      "Heterogeneous seasonality and large shocks from events like Black Friday/Cyber Monday and Prime Day.",
      "Extreme long horizon forecasting (up to 365 days ahead) across thousands of SKUs and multiple channels.",
      "Prior ensemble pipeline took >6 hours per cycle and was complex to maintain.",
    ],
    challengeImage: "",
    solutionBadge: "OUR APPROACH",
    solutionTitle: "The Solution",
    solutionSummary:
      "Nixtla and Flieber deployed a TimeGPT based solution fine-tuned for long horizon, sparse, and highly seasonal ecommerce demand replacing ensembles with a single scalable model.",
    solutionPoints: [
      "Integrated TimeGPT directly in Flieber’s workflow, unifying the pipeline into one model.",
      "Adapted for long-horizon daily forecasts with robustness to shocks and sparse histories.",
      "Delivered forecasts in under 5 minutes for the full client base, enabling rapid replanning.",
    ],
    solutionImage: "",
  },
  testimonial: {
    quote: null,
    authorName: null,
    authorTitle: null,
  },
  businessOutcomes: {
    badge: "MEASURABLE IMPACT",
    sectionTitle: "Business Outcomes",
    sectionDescription:
      "TimeGPT delivered faster, more accurate forecasts with lower compute, unlocking better inventory and cash-flow decisions.",
    outcomes: [
      {
        title: "Speed & Scalability",
        description:
          "Reduced end-to-end runtime from 6 hours to under 5 minutes (>70× speedup) while scaling to hundreds of thousands of time series.",
        iconPath: "M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z",
        bulletPoints: [
          "Unified single model pipeline",
          "Rapid cycle time for replanning",
        ],
      },
      {
        title: "Accuracy & Cost Efficiency",
        description:
          "Nearly 30% lower forecast errors on average with reduced computation costs and simpler maintenance.",
        iconPath:
          "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
        bulletPoints: ["Lower compute spend", "Minimal maintenance overhead"],
      },
      {
        title: "Inventory & Margin Impact",
        description:
          "Faster, more accurate forecasts help minimize stockouts, avoid excess inventory, and optimize working capital, improving margins and customer satisfaction.",
        iconPath: "M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z",
        bulletPoints: [
          "Reduced lost sales from stockouts",
          "Less capital tied in inventory",
        ],
      },
    ],
  },
};

export default data;
