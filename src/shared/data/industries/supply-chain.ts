import type { IndustryCaseStudy } from "./types";

const dataSupplyChain: IndustryCaseStudy = {
  metadata: {
    title: "Supply Chain",
    description:
      "Modernize your supply chain demand forecasting pipeline with TimeGPT. Predict demand at every SKU and location, accounting for promotions, holidays, and intermittent sales.",
    slug: "supply-chain",
    canonical: "/industries/supply-chain",
    ogTitle: "Transforming Supply Chain Forecasting with TimeGPT | Nixtla",
    ogDescription:
      "Modernize your supply chain demand forecasting pipeline with state-of-the-art foundation models.",
    ogUrl: "https://www.nixtla.io/industries/supply-chain",
    ogImage: "/img/cases/supply/supply.webp",
  },
  hero: {
    breadcrumbs: [
      { label: "Industries", href: "/industries" },
      { label: "Supply Chain & Logistics" },
    ],
    title: "Transforming Supply Chain Forecasting with TimeGPT",
    description:
      "Modernize your demand forecasting pipeline with state-of-the-art foundation models, delivering higher accuracy and efficiency across all levels of your supply chain.",
    image: "/img/cases/supply/supply.webp",
    imageAlt: "Container port with cargo ships",
    stats: [
      { keyResult: "[50%]", title: "Accuracy improvement" },
      { keyResult: "[80%]", title: "Lower compute costs" },
      { keyResult: "[95%]", title: "Code reduction" },
      { keyResult: "[85%]", title: "Time to value reduced" },
    ],
  },
  sidebar: [
    { label: "Industry", value: "Supply Chain & Logistics" },
    { label: "Use Cases", value: "Demand forecasting, Inventory optimization, Production planning, Workforce scheduling" },
    { label: "Key Benefits", value: "Up to 50% accuracy improvement, 80% lower compute costs, 95% code reduction, Days to deployment" },
    { label: "Solution", value: "TimeGPT - Foundation model for time series forecasting" },
    { label: "Deployment", value: "Self-hosted, Cloud-compatible, Python & R SDK" },
  ],
  intro: {
    summary:
      "Demand forecasting is a critical function in supply chain management, informing production planning, inventory positioning, workforce scheduling, and capital allocation. Accurate forecasts reduce stockouts, raise fill rates, curb expedites, and lower waste.",
    blocks: [
      { label: "Problem", text: "Organizations struggle with model obsolescence, diminishing accuracy returns, high maintenance costs, siloed solutions, and inherent data challenges. Traditional forecasting pipelines require extensive expertise, frequent retraining, and complex feature engineering." },
      { label: "Approach", text: "TimeGPT, the first published pretrained foundation model for time series, bypasses the traditional cost versus accuracy tradeoff. It delivers strong accuracy with minimal tuning, lowering engineering effort and compute while providing consistent performance across use cases and scales." },
    ],
  },
  sections: [
    {
      id: "section1",
      title: "Demand Forecasting in Supply Chain Management",
      paragraphs: [
        "Demand forecasting is a critical function in supply chain management, informing production planning, inventory positioning, workforce scheduling, and capital allocation. Accurate and timely forecasts align procurement, manufacturing, logistics, merchandising, and sales; they reduce stockouts, raise fill rates, curb expedites, and lower waste in perishables and slow movers, improving margins and sustainability.",
        "Financially, better forecast quality enables lower safety stocks for a given service target, freeing working capital and strengthening overall performance.",
        "Supply chains of global enterprises span multiple levels with thousands of SKUs, channels, and locations. Multiple forecasts are required across horizons and granularities: long-horizon, coarse-grained projections guide budgets, capacity, and manufacturing strategy, while short-horizon, fine-grained forecasts by SKU and location drive distribution, replenishment, and labor scheduling. In this context, demand forecasting is not a one-time pipeline but a system that supports decisions at every level of the organization.",
      ],
      image: {
        src: "/img/cases/supply/section-1.webp",
        alt: "Busy warehouse with workers and pallets",
      },
    },
    {
      id: "section2",
      title: "Current Practice and Common Pain Points",
      paragraphs: [
        "Through our open source and enterprise products we have supported hundreds of organizations across industries, sizes, and regions in building demand forecasting pipelines. Most maintain dedicated teams of engineers and data scientists who design, implement, and operate these systems.",
        "In most organizations, each use case is addressed with a separate pipeline that follows a similar lifecycle: data collection from ERP, POS, and planning systems; cleaning, alignment, and calendarization; pre-processing; model selection; training and hyperparameter tuning; backtesting and benchmarking; deployment to batch or streaming inference; and ongoing monitoring with periodic retraining. For demand forecasting, practitioners utilize general-purpose models that span a range from classical statistics to machine learning and deep learning.",
        "We have identified the following common pain points:",
      ],
      bullets: [
        {
          n: "01",
          title: "Model obsolescence and talent constraints",
          body: "Many organizations, particularly non-technical enterprises and public agencies, rely on outdated models. Developing and maintaining state-of-the-art models requires scarce expertise, sustained experimentation, and careful MLOps practices, which are often unavailable or underfunded.",
        },
        {
          n: "02",
          title: "Diminishing accuracy returns",
          body: "Initial accuracy gains are attainable with traditional methods. Subsequent improvement typically demands domain-specific feature engineering, extensive hyperparameter search, and data-specific tuning. The marginal benefit declines as effort and complexity rise.",
        },
        {
          n: "03",
          title: "High maintenance and compute costs",
          body: "Traditional pipelines depend on frequent expensive retraining, handcrafted features, and model ensembles to address heterogeneous demand patterns. These practices increase infrastructure spend, prolong release cycles, and produce large codebases that are costly to maintain.",
        },
        {
          n: "04",
          title: "Siloed and ad hoc solutions",
          body: "Enterprises face multiple use cases across levels, regions, and horizons. Problems are often addressed one at a time, or not at all, yielding inconsistent methodologies, duplicated work, and technical debt. Important applications can remain on simple baselines or are left unmodeled.",
        },
        {
          n: "05",
          title: "Inherent data and structure challenges",
          body: "Intermittent sales, holiday spikes, promotional events, hierarchical coherence, all complicate learning. Traditional models often require manual interventions to handle missing data, calendar effects, and new product introductions. Achieving coherent and accurate forecasts across hierarchies remains a persistent challenge.",
        },
      ],
    },
    {
      id: "section3",
      title: "Our Product: TimeGPT",
      paragraphs: [
        "At the core of our enterprise solution is TimeGPT, the first published pretrained foundation model for time series. TimeGPT relies on a proprietary transformer-based architecture designed to model time series, trained on a massive and diverse corpus of temporal data. TimeGPT produces point forecasts and calibrated prediction intervals, incorporates exogenous variables, and can be finetuned at different layers.",
        "TimeGPT bypasses the traditional cost versus accuracy tradeoff. In classical pipelines, more sophisticated models usually have a higher accuracy ceiling but require greater expertise and compute, and are harder to tune. Teams spend significant time on feature engineering, hyperparameter search, architecture selection, and retraining schedules, often maintaining ensembles to handle heterogeneous patterns. This raises infrastructure spend and lengthens iteration cycles. TimeGPT delivers strong accuracy with minimal tuning, which lowers engineering effort and compute while providing consistent performance across use cases and scales.",
        "TimeGPT is accessible through our public SDK in Python and R, the most commonly used languages among practitioners. With a few lines of code, teams can produce forecasts, fine tune on their data, and run backtesting for evaluation. Inputs and outputs mirror our open source ecosystem to facilitate a smooth transition from existing workflows.",
        "TimeGPT is available as a packaged, fully self hosted solution that keeps data within the customer\u2019s environment. It is compatible with all major cloud providers and can also run on local machines. Installation is a single command that handles dependencies and automatically detects available hardware.",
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
        "<strong>Accuracy:</strong> Higher average accuracy, up to 50% over baselines and popular models.",
        "<strong>Ease of use:</strong> Install, fine tune, and run inference in a few lines of code. Codebases have been reduced by as much as 95%.",
        "<strong>Lower compute:</strong> Zero shot capabilities cut computational cost by up to 80%. Clients have reduced runtime from 6 hours to 5 minutes for thousands of series.",
        "<strong>Time to value:</strong> Teams have delivered new use cases from installation to production in days rather than months, reducing time to value by about 85%. Solutions are reusable across use cases.",
      ],
    },
    {
      id: "section5",
      title: "Trusted by Industry Leaders",
      paragraphs: [
        "Organizations across industries trust TimeGPT to power their supply chain forecasting operations.",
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
        timegpt: "<strong>+10 &ndash; 45%</strong> vs baselines",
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
      "Organizations across industries trust TimeGPT to power their supply chain forecasting operations.",
    columns: [
      { header: "/ Company", key: "company" },
      { header: "/ Revenue", key: "revenue" },
      { header: "/ Industry", key: "industry" },
      { header: "/ Country", key: "country" },
    ],
    rows: [
      {
        company: "Decathlon",
        revenue: "$17.5B",
        industry: "Sporting Goods",
        country: "France",
      },
      {
        company: "Unilever",
        revenue: "$60.8B",
        industry: "Fast-Moving Consumer Goods (FMCG)",
        country: "USA",
      },
      {
        company: "Flieber",
        revenue: "$10M",
        industry: "SaaS",
        country: "USA",
      },
      {
        company: "Nestle",
        revenue: "$101.6B",
        industry: "Food &amp; Beverage",
        country: "Global",
      },
      {
        company: "IMSS",
        revenue: "$52B",
        industry: "Government / Healthcare &amp; Social Security",
        country: "Mexico",
      },
      {
        company: "Zalando",
        revenue: "$10.6B",
        industry: "E-Commerce / Retail",
        country: "Germany",
      },
      {
        company: "Boston Scientific",
        revenue: "$13.5B",
        industry: "Medical Devices",
        country: "USA",
      },
      {
        company: "KIA",
        revenue: "$69.8B",
        industry: "Automotive",
        country: "South Korea",
      },
      {
        company: "Skulicity",
        revenue: "&mdash;",
        industry: "Software / IT Services &amp; Consulting",
        country: "USA",
      },
    ],
  },
};

export default dataSupplyChain;
