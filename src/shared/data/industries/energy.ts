import type { IndustryCaseStudy } from "./types";

const dataEnergy: IndustryCaseStudy = {
  metadata: {
    title: "Energy",
    description:
      "Modernize your energy demand forecasting pipeline with TimeGPT. State-of-the-art foundation models for electricity load, renewable generation, and price forecasting.",
    slug: "energy",
    canonical: "/industries/energy",
    ogTitle:
      "Transforming Electricity Market Forecasting with TimeGPT | Nixtla",
    ogDescription:
      "Modernize your energy demand forecasting pipeline with state-of-the-art foundation models.",
    ogUrl: "https://www.nixtla.io/industries/energy",
    ogImage: "/img/cases/energy/energy.webp",
  },
  hero: {
    breadcrumbs: [
      { label: "Industries", href: "/industries" },
      { label: "Electricity Market Forecasting" },
    ],
    title: "Transforming Electricity Market Forecasting with TimeGPT",
    description:
      "Modernize your forecasting pipelines with state-of-the-art foundation models, delivering higher accuracy and efficiency for power producers, utilities, retailers, storage operators, and trading desks.",
    image: "/img/cases/energy/energy.webp",
    imageAlt: "High-voltage power transmission tower under sky",
    stats: [
      { keyResult: "[42%]", title: "Accuracy improvement" },
      { keyResult: "[80%]", title: "Lower compute costs" },
      { keyResult: "[95%]", title: "Code reduction" },
      { keyResult: "[85%]", title: "Time to value reduced" },
    ],
  },
  sidebar: [
    { label: "Industry", value: "Electricity Markets & Power Systems" },
    { label: "Use Cases", value: "Day-ahead bidding, Load forecasting, Renewables forecasting, Price forecasting, Battery optimization" },
    { label: "Key Benefits", value: "Up to 42% accuracy improvement, 80% lower compute costs, 95% code reduction, Days to deployment" },
    { label: "Solution", value: "TimeGPT - Foundation model for time series forecasting" },
    { label: "Deployment", value: "Self-hosted, Cloud-compatible, Python & R SDK" },
  ],
  intro: {
    summary:
      "Electricity market forecasting is a critical function for power producers, utilities, retailers, storage operators, and trading desks. It informs hedging and procurement, bidding and unit commitment, intraday dispatch, retail load risk management, and battery charge and discharge strategies.",
    blocks: [
      { label: "Problem", text: "Market participants struggle with model obsolescence, diminishing accuracy returns, high maintenance costs, fragmented solutions, inherent market data challenges, and volatility. Traditional pipelines require extensive feature engineering, frequent retraining, and constant recalibration to keep up with changing conditions." },
      { label: "Approach", text: "TimeGPT bypasses the traditional cost versus accuracy tradeoff. It delivers strong accuracy with minimal tuning, reducing engineering and compute while providing consistent performance across markets, targets, and scales. TimeGPT supports exogenous variables for context awareness under shifting conditions." },
    ],
  },
  sections: [
    {
      id: "section1",
      title: "Electricity Market Forecasting",
      paragraphs: [
        "Electricity market forecasting is a critical function for power producers, utilities, retailers, storage operators, and trading desks. It informs hedging and procurement, bidding and unit commitment, intraday dispatch, retail load risk management, and battery charge and discharge strategies. As volatility rises with growing weather sensitivity and renewable penetration, forecast quality directly translates into fewer costly surprises and more profitable decisions.",
        "Modern markets require periodic forecasts of the fundamentals across horizons, granularities, and regions. Short-horizon forecasts support position management, arbitrage opportunities, and rapid re-optimization as conditions change, while mid-term horizons guide seasonal hedging, maintenance planning, and capacity and portfolio strategy. In this context, forecasting is not a one-off model run but a decision system that continuously supports multiple market components to improve reliability and overall grid efficiency.",
      ],
      image: {
        src: "/img/cases/energy/section-1.webp",
        alt: "Dense city skyline glowing at night",
      },
    },
    {
      id: "section2",
      title: "Current Practice and Common Pain Points",
      paragraphs: [
        "Through our open source and enterprise products we have supported many organizations across regions in building forecasting pipelines. Most maintain dedicated teams of engineers and data scientists who design, implement, and operate these systems.",
        "In most organizations, each market and forecast target is addressed with a separate pipeline that follows a similar lifecycle: ingesting data from market operators and internal systems such as prices, load, generation, weather, outages, and constraints; cleaning and aligning time stamps and market calendars; feature engineering and preprocessing; model selection; training and tuning; backtesting across regimes and stress periods; deployment to batch or low-latency inference; and ongoing monitoring with frequent recalibration.",
        "We have identified the following common pain points:",
      ],
      bullets: [
        {
          n: "01",
          title: "Model obsolescence and talent constraints",
          body: "Many market participants still rely on legacy statistical stacks and brittle feature pipelines. Maintaining state-of-the-art forecasting across many regions, products, and horizons requires scarce expertise in time series, market design, and MLOps, which is hard to staff and sustain.",
        },
        {
          n: "02",
          title: "Diminishing accuracy returns",
          body: "Baseline improvements are often straightforward, but further gains usually require heavy market-specific work: weather and renewable feature engineering, congestion and outage signals, regime-aware validation, and extensive tuning. The marginal benefit declines as complexity rises.",
        },
        {
          n: "03",
          title: "High maintenance, latency, and compute costs",
          body: "Pipelines typically need frequent retraining, ensembles, and constant recalibration to keep up with changing conditions. Supporting low-latency or frequent refresh cycles across many nodes and signals can drive large infrastructure spend and operational burden.",
        },
        {
          n: "04",
          title: "Fragmented solutions across markets and targets",
          body: "Firms face many combinations of regions, market operators, nodes, and forecast targets. Solutions are often built one market or one signal at a time, leading to duplicated work, inconsistent methods, and technical debt, while some nodes or products remain on weak baselines.",
        },
        {
          n: "05",
          title: "Inherent market data and structure challenges",
          body: "Power markets involve irregular time conventions, changing market rules, negative prices, scarcity events, and topology-driven effects like congestion. Data gaps, revisions, and non-stationarity are common, and achieving stable performance across regimes remains difficult.",
        },
        {
          n: "06",
          title: "Volatility and regime shifts",
          body: "Weather extremes, renewable variability, fuel price moves, transmission outages, and policy or rule changes can rapidly alter relationships that models learned in the past. Forecasting systems must stay robust under sudden distribution shifts, not just average conditions.",
        },
      ],
    },
    {
      id: "section3",
      title: "Our Product: TimeGPT",
      paragraphs: [
        "At the core of Nixtla Enterprise is TimeGPT, the first published pretrained foundation model for time series. TimeGPT uses a proprietary transformer-based architecture built for time series and trained on a large, diverse corpus of temporal data. It produces point forecasts and calibrated prediction intervals, supports exogenous variables for context awareness under shifting conditions, and can be fine-tuned at different layers.",
        "TimeGPT bypasses the traditional cost versus accuracy tradeoff. In classical power market pipelines, higher accuracy often requires extensive feature engineering around weather, renewables, outages, and congestion, plus constant retuning and frequent retraining to keep up with volatility. Teams frequently maintain ensembles per region, node, and horizon, which increases operational burden and slows iteration. TimeGPT delivers strong accuracy with minimal tuning, reducing engineering and compute while providing consistent performance across markets, targets, and scales.",
        "TimeGPT is accessible through our public SDK in Python and R. With a few lines of code, teams can generate forecasts, incorporate exogenous covariates, fine-tune on their own data, and run backtesting for evaluation. Inputs and outputs align with our open source ecosystem to enable a smooth transition from existing workflows.",
        "TimeGPT is also available as a packaged, fully self-hosted solution that keeps data within the customer\u2019s environment. It is compatible with major cloud providers and can run on local infrastructure. Installation is a single command that manages dependencies and automatically detects available hardware.",
      ],
    },
    {
      id: "section4",
      title: "Value Proposition",
      paragraphs: [
        "Our enterprise solution modernizes forecasting pipelines with state-of-the-art methods, delivering higher quality outputs with only a few lines of code. Customers report measurable gains across accuracy, efficiency, and time to value, increasing throughput while maintaining or improving service levels to stakeholders.",
      ],
      outcomesTitle: "Forecasting Outcomes",
      outcomes: [
        "<strong>Accuracy:</strong> Higher average accuracy, up to 42% over baselines and popular models.",
        "<strong>Ease of use:</strong> Install, fine tune, and run inference in a few lines of code. Codebases have been reduced by as much as 95%.",
        "<strong>Lower compute:</strong> Zero shot capabilities cut computational cost by up to 80%. Clients have reduced runtime from 6 hours to 5 minutes for thousands of series.",
        "<strong>Time to value:</strong> Teams have delivered new use cases from installation to production in days rather than months, reducing time to value by about 85%. Solutions are reusable across use cases.",
      ],
    },
    {
      id: "section5",
      title: "Trusted by Industry Leaders",
      paragraphs: [
        "Organizations across the electricity market trust TimeGPT to power their forecasting operations.",
      ],
    },
  ],
  comparisonTable: {
    columns: [
      { header: "", key: "metric" },
      { header: "/ TimeGPT", key: "timegpt" },
      { header: "/ Other / Alternatives", key: "alternatives" },
    ],
    rows: [
      {
        metric: "Accuracy",
        timegpt: "<strong>+10 &ndash; 42%</strong> vs baselines",
        alternatives: "Baseline results; varies by team and stack",
      },
      {
        metric: "Codebase",
        timegpt:
          "<strong>&asymp;4 &ndash; 20</strong> lines to train/forecast/deploy",
        alternatives: "<strong>1,000 - 10,000</strong> lines",
      },
      {
        metric: "Time to value",
        timegpt: "<strong>Days</strong> to deployment",
        alternatives: "<strong>Months</strong> to build and deployment",
      },
      {
        metric: "Runtime",
        timegpt:
          "<strong>&lt;1 min</strong> for <strong>100k+</strong> series",
        alternatives:
          "<strong>Up to 6 hours</strong> for <strong>100k+</strong> series",
      },
      {
        metric: "Team size",
        timegpt: "<strong>&lt;1 FTE</strong> to maintain",
        alternatives: "3+ FTEs to maintain",
      },
      {
        metric: "Compute cost",
        timegpt:
          "Up to <strong>80%</strong> lower due to zero-shot inference",
        alternatives: "Higher, frequent retraining and tuning",
      },
    ],
  },
  companiesTable: {
    title: "Trusted by Industry Leaders",
    description:
      "Organizations across the electricity market trust TimeGPT to power their forecasting operations.",
    columns: [
      { header: "/ Company", key: "company" },
      { header: "/ Industry", key: "industry" },
      { header: "/ Country", key: "country" },
    ],
    rows: [
      {
        company: "CNR",
        industry: "Hydropower &amp; Energy",
        country: "France",
      },
      {
        company: "Intergrid",
        industry: "Energy / Grid Services",
        country: "Australia",
      },
      {
        company: "Gridstor",
        industry: "Battery Storage",
        country: "USA",
      },
    ],
  },
};

export default dataEnergy;
