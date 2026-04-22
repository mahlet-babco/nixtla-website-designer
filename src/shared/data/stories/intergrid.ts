const dataIntergrid = {
  metadata: {
    title: "Intergrid Cuts Forecast Deployment Time by 80% With TimeGPT",
    description:
      "With Nixtla's TimeGPT, Intergrid rapidly scales reliable forecasting across new power markets while giving its analytics team the capacity to focus on optimization and expansion. 80% reduction in deployment time, 20% more accurate predictions, and 1-week onboarding for new customers.",
    ogImage: "/img/customers/success-stories/intergrid_overview.webp",
    keywords:
      "TimeGPT, energy forecasting, industrial heat, electrification, power markets, demand forecasting, Intergrid, district heating, time series forecasting",
    slug: "intergrid",
  },
  hero: {
    heroTitle: "Intergrid Cuts Forecast Deployment Time by 80% and Accelerates Market Expansion With TimeGPT",
    heroDescription:
      "With Nixtla's TimeGPT, Intergrid rapidly scales reliable forecasting across new power markets while giving its analytics team the capacity to focus on optimization and expansion.",
    heroImage: "/img/customers/success-stories/intergrid_overview.webp",
    clientName: "Intergrid",
    clientLogo: "/img/customers/logos/intergrid.svg",
    clientIndustry: "Energy Technology, Industrial Heat Electrification",
  },
  keyResults: {
    sectionTitle: "Key Results",
    sectionDescription:
      "Dramatic improvements in deployment speed, accuracy, and customer onboarding",
    results: [
      {
        text: "Deployment Time Reduction",
        value: "80%",
        description:
          "Reduced forecast deployment time from multiple days of manual setup to under an hour.",
      },
      {
        text: "Forecast Accuracy Improvement",
        value: "20%",
        description:
          "More accurate predictions on market fundamentals compared to Intergrid's previous forecasting approach.",
      },
      {
        text: "Customer Onboarding",
        value: "1 week",
        description:
          "Onboarding time for new industrial heat customers, enabling rapid market expansion.",
      },
    ],
  },
  companyOverview: {
    sectionTitle: "Overview",
    backgroundImage: "/img/customers/success-stories/intergrid_overview.webp",
    paragraphs: [
      "Intergrid is an energy technology company accelerating the shift from biomass-, gas-, and oil-based industrial heat to fully electrified systems. Through both asset optimization and a heat-as-a-service model, Intergrid manages forecasting, market participation, and operations for electric boilers and heat pumps across factories, greenhouses, and district heating networks, enabling customers to access emissions-free heat at predictable costs.",
    ],
    stats: [
      { label: "Industry", value: "Energy Technology" },
      { label: "Focus", value: "Industrial Heat Electrification" },
      { label: "Markets", value: "Finland & Expanding" },
    ],
  },
  featuredTestimonial: {
    quote:
      "Our systems heat factories and even entire cities, so reliability isn’t optional. Nixtla’s TimeGPT gives us the confidence and speed we need to scale electrified heat safely and across new markets.",
    authorName: "Jaakko Hyppönen",
    authorTitle: "Head of Analytics at Intergrid",
  },
  challengeSolution: {
    challengeBadge: "BUSINESS CHALLENGES",
    challengeTitle: "The Challenge",
    challengeSummary:
      "As Intergrid prepared to expand beyond Finland, Jaakko Hyppönen, Head of Analytics, faced a sharp rise in forecasting demands across new geographies, each with its own market dynamics, weather patterns, and operational dependencies. Forecasts shape every major decision Intergrid makes: how much heat a customer site will need, how competitors operate their electric boilers, and how power prices will evolve each hour. Errors can directly affect real-world infrastructure, from factory heating systems to large greenhouse operations and municipal networks. <br /> <br /> \
      Before Nixtla, Intergrid relied on traditional time series forecasting models that required extensive manual setup, tuning, and validation for each new customer site and market. This approach worked when the company operated in Finland alone, but it became increasingly difficult to sustain as Intergrid expanded into additional European markets. <br /> <br />",
    challengeNarrative: [],
    challengeQuote: {
      text: "As we expanded beyond Finland, the volume of forecasting work exploded. Traditional methods couldn't keep up, and we couldn't risk unreliable forecasts when real industrial heating systems were on the line.",
      author: "Jaakko Hyppönen, Head of Analytics",
    },
    challengePoints: [
      "Each new geography required adapting forecasts to different consumption patterns, weather conditions, and market behaviors, creating significant engineering overhead. As a result, before Intergrid could onboard a new customer site, teams often spent several days preparing and validating forecasts to ensure the level of accuracy required to safely control industrial heating systems.",
      "To support rapid expansion while maintaining strict safety and reliability standards, Intergrid needed a forecasting solution that was fast to deploy, accurate out of the box, and able to scale seamlessly across new markets with minimal engineering effort.",
      "Building a single global forecasting model internally was not a viable option. The data volume, compute requirements, and specialized expertise required far exceeded what a fast-growing company could support. Open-source foundation models offered partial capabilities, but none delivered the combination Intergrid needed, including configurability, ease of integration, and operational reliability across thousands of time series and diverse European markets.",
    ],
    challengeImage: "",
    solutionTitle: "The Solution",
    solutionSummary:
      "<b>TimeGPT delivers fast, accurate, and scalable forecasts across all operations</b> <br /> <br /> \
        Intergrid adopted Nixtla's TimeGPT as its unified forecasting engine, replacing traditional models with a scalable, foundation-model-powered workflow. Integration took less than an hour, an immediate improvement over the multiple days typically required to build and tune manual forecasts. <br /> <br /> \
        Today, TimeGPT runs continuously across Intergrid's customer network, forecasting heat demand and power market movements on an hourly basis. These forecasts feed directly into Intergrid's optimization platform, guiding decisions on when to run electric boilers, when to draw from thermal storage, and how to position bids across Nordic power markets. With reliable API performance and consistent response times, Intergrid meets hourly market submission deadlines without interruption, ensuring safe and continuous operation of real-world heating infrastructure. <br /> <br /> \
        Nixtla's clear documentation and copy-and-paste prompts made it straightforward for the team to get started. Intergrid set up the initial forecasting pipeline by feeding historical data into TimeGPT, generating API calls using guided examples, and connecting the output directly into its existing analytics stack. Once configured, the team sends data to TimeGPT through a simple API request and receives ready-to-use forecasts without maintaining training pipelines, compute infrastructure, or model-serving systems. <br /> <br /> \
        As Jaakko puts it, “You can just send a request with your data, and TimeGPT returns a ready-made forecast. It's super painless, and we don't need to set anything up on our end.” <br /> <br /> \
        TimeGPT's ability to incorporate exogenous variables, including weather forecasts, historical temperatures, and power market data, produces more context-aware predictions. Its configurability allows Intergrid to adjust forecasting horizons, inputs, and confidence levels, see the impact, and fine-tune performance without rebuilding tailored models for each new geography or customer site. This flexibility replaces the per-market re-engineering that previously slowed expansion. <br /> <br /> \
        TimeGPT also improves over time without additional engineering effort. As Nixtla releases new model generations, Intergrid upgrades by changing a configuration parameter, immediately benefiting from accuracy improvements without retraining or re-architecting systems. This reliability and automation give the team the bandwidth to explore new power market products, such as intraday, balancing, and reserve markets, and to evaluate unfamiliar European geographies with minimal operational lift. <br /> <br /> \
      ",
    solutionNarrative: [],
    solutionQuotes: [
      {
        text: "Getting TimeGPT running took under an hour and instantly replaced forecasts that used to take days. Seeing that kind of accuracy right away removed any skepticism—we could trust it from day one.",
        author: "Jaakko Hyppönen",
      },
    ],
    solutionPoints: [],
    solutionImage: "",
  },
  testimonial: {
    quote: "Nixtla's TimeGPT lets us focus on new markets and complex optimization strategies. It's a core enabler of how we scale industrial heat electrification quickly and safely.",
    authorName: "Jaakko Hyppönen",
    authorTitle: "Head of Analytics at Intergrid",
  },
  businessOutcomes: {
    badge: "MEASURABLE IMPACT",
    sectionTitle: "Business Outcomes",
    sectionDescription: "",
    resultsSummary: [
      "80% reduction in forecast deployment time (from multiple days of manual setup to under an hour)",
      "20% more accurate predictions on market fundamentals (compared to Intergrid's previous forecasting approach)",
      "1-week onboarding for new industrial heat customers",
    ],
    resultsNarrative:
      "<b>Intergrid accelerates expansion while strengthening forecasting performance</b> <br /> <br /> \
        With Nixtla's TimeGPT, Intergrid onboards new customers dramatically faster, expanding into new European markets without heavy engineering overhead. The platform also enables the analytics team to shift from repetitive model tuning to complex bidding and control strategies that increase revenue opportunities for customers. <br/> <br/> \
        As Nixtla releases new generations of TimeGPT, Intergrid gains accuracy improvements that strengthen their ability to evaluate new market products and expand confidently into additional geographies.",
    outcomes: [
      {
        title: "Rapid Deployment & Scalability",
        description:
          "80% reduction in forecast deployment time enables Intergrid to onboard new customers dramatically faster and expand into new European markets without heavy engineering overhead.",
        iconPath: "M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z",
        bulletPoints: [
          "From multiple days to under an hour for new forecast setup",
          "1-week onboarding for new industrial heat customers",
        ],
      },
      {
        title: "Improved Forecast Accuracy",
        description:
          "20% more accurate predictions on market fundamentals strengthen Intergrid's ability to evaluate new market products and expand confidently into additional geographies.",
        iconPath:
          "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
        bulletPoints: [
          "Context-aware predictions with weather and market data",
          "Continuous improvement with each TimeGPT generation",
        ],
      },
      {
        title: "Strategic Focus & Expansion",
        description:
          "Analytics team shifted from repetitive model tuning to exploring new power market products including intraday, balancing, and reserve markets across unfamiliar European geographies.",
        iconPath:
          "M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
        bulletPoints: [
          "Focus on optimization strategies instead of model maintenance",
          "Rapid evaluation of new markets and products",
        ],
      },
    ],
    closingQuote: {
      text: "Nixtla's TimeGPT lets us focus on new markets and complex optimization strategies. It's a core enabler of how we scale industrial heat electrification quickly and safely.",
      author: "Jaakko Hyppönen, Head of Analytics",
    },
  },
};

export default dataIntergrid;
