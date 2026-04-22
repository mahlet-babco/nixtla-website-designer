const dataTradesmith = {
  metadata: {
    title: "AI Investment Forecasting | TradeSmith Case Study",
    description:
      "TradeSmith leverages Nixtla’s TimeGPT to generate over 500,000 forecasts per month across 22,000+ financial time series, outperforming legacy models and streamlining feature engineering.",
    ogImage: "/img/customers/success-stories/og_ready.webp",
    keywords:
      "TimeGPT, financial forecasting, TradeSmith, AI forecasting, predictive analytics, fintech",
    slug: "tradesmith",
  },
  hero: {
    heroTitle: "Scalable, Accurate Forecasts for Investors",
    heroDescription:
      "TradeSmith integrates Nixtla’s TimeGPT to forecast 22,000+ financial time series daily—delivering half-a-million forecasts per month with minimal tuning.",
    heroImage: "/img/customers/success-stories/trade_hero.webp",
    clientName: "TradeSmith",
    clientLogo: "/img/customers/logos/tradesmith-black.svg",
    clientIndustry: "Fintech, Investment Analytics",
  },
  keyResults: {
    sectionTitle: "Key Results",
    sectionDescription:
      "High-volume forecasting, superior model performance, and streamlined analytics",
    results: [
      {
        text: "Daily Forecasts",
        value: "22,000+",
        description:
          "Forecasted time series every day, powering 100,000+ forecasts per month.",
      },
      {
        text: "Model Performance",
        value: "Improved",
        description:
          "TimeGPT surpassed legacy xgboost models in both accuracy and speed with minimal tuning.",
      },
      {
        text: "Simplified Feature Engineering",
        value: "Reduced Complexity",
        description:
          "Cut the number of required exogenous variables and streamlined integration of historic and future features.",
      },
    ],
  },
  companyOverview: {
    sectionTitle: "Overview",
    backgroundImage: "/img/customers/success-stories/trade_overview.webp",
    subtitle:
      "TradeSmith is a financial technology company delivering investment research, portfolio analytics, and predictive tools to over 60,000 active investors.",
    paragraphs: [
      "The platform uses Nixtla’s TimeGPT to forecast more than 100,000 forecasts each month.",
      "By replacing tree-based models in production, TradeSmith achieved higher accuracy, faster predictions, and greater scalability across their analytics suite.",
      "With support from Nixtla’s scientific team, they tailored TimeGPT through professional services to meet their unique investment forecasting needs.",
    ],
    stats: [
      { label: "Active Investors", value: "60,000+" },
      { label: "Monthly Forecasts", value: "100,000+" },
      { label: "Time Series Forecasted", value: "22,000+" },
    ],
  },
  challengeSolution: {
    challengeBadge: "BUSINESS CHALLENGES",
    challengeTitle: "The Challenge",
    challengeSummary:
      "TradeSmith needed to scale forecasting to tens of thousands of time series daily, improve accuracy over legacy models, and simplify the integration of exogenous features.",
    challengePoints: [
      "High complexity and volatility of financial time series forecasting.",
      "Legacy tree-based models struggled with accuracy, speed, and scalability.",
      "Feature engineering was cumbersome due to numerous exogenous variables.",
    ],
    challengeImage: "",
    solutionBadge: "OUR APPROACH",
    solutionTitle: "The Solution",
    solutionSummary:
      "Nixtla’s TimeGPT was integrated into TradeSmith’s production pipeline, replacing tree-based models and leveraging zero-shot capabilities to deliver reliable forecasts at scale.",
    solutionPoints: [
      "Forecasted 22,000+ series daily with zero-shot predictions.",
      "Outperformed xgboost models in accuracy and inference speed.",
      "Streamlined exogenous variable handling with minimal tuning.",
    ],
    solutionImage: "",
  },
  testimonial: {
    quote:
      "TimeGPT outperformed our legacy xgboost models, delivering more reliable forecasts with minimal tuning and scaling effortlessly to half-a-million forecasts per month.",
    authorName: "Michael Carr.",
    authorTitle: "Chief, Quantitative Research",
  },
  businessOutcomes: {
    badge: "MEASURABLE IMPACT",
    sectionTitle: "Business Outcomes",
    sectionDescription:
      "TimeGPT drove superior forecast accuracy, massive scale, and simplified feature workflows—empowering TradeSmith’s investors with actionable insights.",
    outcomes: [
      {
        title: "High-Volume Forecasting",
        description:
          "Generated over 100,000 forecasts per month across 22,000+ time series.",
        iconPath: "M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z",
        bulletPoints: [
          "22,000+ daily time series forecasts",
          "100,000+ monthly forecasts",
        ],
      },
      {
        title: "Improved Accuracy & Speed",
        description:
          "Outperformed legacy xgboost models with higher accuracy and faster inference.",
        iconPath:
          "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
        bulletPoints: ["Superior forecast accuracy", "Faster prediction times"],
      },
      {
        title: "Streamlined Analytics",
        description:
          "Reduced exogenous variable requirements and simplified feature engineering workflows.",
        iconPath: "M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z",
        bulletPoints: [
          "Easily add historic and future exogenous variables",
          "Lower maintenance overhead",
        ],
      },
    ],
  },
};

export default dataTradesmith;
