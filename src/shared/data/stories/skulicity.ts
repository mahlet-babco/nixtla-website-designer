const dataSkulicity = {
  metadata: {
    title: "Skulicity Cuts Forecast Runtime By Over 50% With TimeGPT",
    description:
      "How Skulicity transformed a compute-heavy forecasting pipeline into a scalable, production-ready system with TimeGPT, enabling faster replenishment decisions across dynamic retail supply chains",
    ogImage: "/img/customers/success-stories/og_ready.webp",
    keywords:
      "forecasting, retail supply chain, TimeGPT, Skulicity, Nixtla, compute optimization, Microsoft Fabric, production forecasting",
    slug: "skulicity",
  },
  hero: {
    heroTitle: "Scalable Forecasting for Dynamic Retail Supply Chains",
    heroDescription:
      "With Nixtla's TimeGPT, Skulicity transformed a compute-heavy forecasting pipeline into a <span class='highlight-text'>scalable, production-ready system</span>, enabling <span class='highlight-text'>faster replenishment decisions</span> across dynamic retail supply chains without replatforming its Microsoft Fabric environment",
    heroImage: "/img/customers/success-stories/skulicity.webp",
    clientName: "Skulicity",
    clientLogo: "/img/customers/logos/skulicity.webp",
    clientLogoWidthPixels: 120,
    clientIndustry: "Retail Analytics & Supply Chain",
  },
  keyResults: {
    sectionTitle: "Key Results",
    results: [
      {
        text: "Reduction in Forecast Runtime",
        value: "50%",
        description:
          "Achieved a <span class='highlight-text'>50% reduction in forecast runtime</span> on selected workloads, completing forecasts in under an hour",
      },
      {
        text: "Unique IDs per Pipeline Run",
        value: "500K",
        description:
          "Processing <span class='highlight-text'>500,000 unique IDs</span> per pipeline run with 3× weekly forecasting cadence at production scale",
      },
      {
        text: "Reduction in Compute Costs",
        value: "50%",
        description:
          "Lowered cloud costs by <span class='highlight-text'>50%</span> in a time-based billing environment while expanding forecasting capabilities",
      },
    ],
  },
  companyOverview: {
    sectionTitle: "About",
    backgroundImage:
      "/img/customers/backgrounds/skulicity.webp",
    paragraphs: [
      "Skulicity is a <span class='highlight-text'>predictive analytics and forecasting platform</span> built for demanding retail supply chains. They help businesses selling to major big-box retailers. Skulicity supports complex planning and replenishment needs across horticulture, perishable grocery, consumer packaged goods, and retail categories where <span class='highlight-text'>demand volatility, short shelf life, and timing precision are critical</span>",
    ],
    stats: [
      {
        label: "Forecast Frequency",
        value: "3× Weekly",
      },
      {
        label: "Unique IDs",
        value: "500K",
      },
      {
        label: "Runtime Reduction",
        value: "50%",
      },
    ],
  },
  featuredTestimonial: {
    quote:
      "\"Forecasting is a critical part of how our customers decide what to stock and when. We needed a solution that could <span class='testimonial-highlight'>run quickly</span>, <span class='testimonial-highlight'>scale reliably</span>, and fit into the way we already work\"",
    authorName: "Barrett Layman",
    authorTitle: "Co-Founder",
    authorImage: "/img/customers/success-stories/skulicity.webp",
  },
  challengeSolution: {
    challengeBadge: "BUSINESS CHALLENGES",
    challengeTitle: "The Challenge",
    challengeSubtitle: "Scaling high-frequency forecasting without sacrificing reliability",
    challengeSummary:
      "For Skulicity, forecasting is a <span class='highlight-text'>core operational function</span> rather than a back-office exercise. The company generates highly granular forecasts, by store, by SKU, by day, that directly inform replenishment decisions for customers operating in fast-moving retail categories. In environments such as horticulture and perishables, where products have short shelf lives and demand is sensitive to external factors, <span class='highlight-text'>forecast timing is just as important as accuracy</span>",
    challengeNarrative: [
      "As Skulicity's customer base expanded, the limitations of its internally built forecasting pipeline became increasingly clear. Co-Founder <span class='highlight-text'>Barrett Layman had originally built the company's R-based forecasting system</span> himself, drawing on experience from forecasting competitions and open forums to support early customer needs. But as data volumes and customer complexity grew, the approach struggled under production demands",
      "Skulicity's technology environment posed unique challenges. Forecasting pipelines ran inside <span class='highlight-text'>Microsoft Fabric, which imposed a strict 300 MB limit on model artifact size</span> and made deploying modern deep learning models difficult without significant re-architecture. As Vinit Agrharkar, Data Engineer Intern at Skulicity, took ownership of the pipeline's day-to-day operation, growing runtime, bespoke code, and deployment constraints increased technical debt and maintenance risk for a lean team",
      "Looking for a more scalable path forward, Barrett began using <span class='highlight-text'>Nixtla's open-source MLForecast library</span> in production and engaged with the Nixtla community. Building on that experience, Vinit proposed trialing TimeGPT as a way to replace the increasingly fragile internal system with a production-ready forecasting foundation",
    ],
    challengePoints: [
      "<span class='highlight-text'>Microsoft Fabric's 300 MB limit</span> on model artifacts made deploying modern deep learning models difficult",
      "<span class='highlight-text'>Growing runtimes</span> of 2-4 hours per client slowed replenishment decisions in time-sensitive retail categories",
      "<span class='highlight-text'>Bespoke code maintenance</span> increased operational risk for a lean team managing complex forecasting pipelines",
    ],
    challengeImage: "",
    challengeQuote: {
      quote:
        '"We wanted something that could grow with us — something more <span class="testimonial-highlight">scalable and production-ready</span> as our customer base expanded"',
      authorName: "Barrett Layman",
      authorTitle: "Co-Founder, Skulicity",
    },
    solutionBadge: "OUR APPROACH",
    solutionTitle: "The Solution",
    solutionSubtitle:
      "TimeGPT enables fast, scalable forecasting within Skulicity's existing Microsoft environment",
    solutionSummary:
      "The team evaluated TimeGPT against its existing pipeline using cross-validation across three criteria that mattered most in production: <span class='highlight-text'>forecast accuracy, compute time, and overall solution complexity</span>. TimeGPT outperformed the internal approach on all three dimensions. It delivered stronger accuracy, ran significantly faster, and required far less bespoke code to operate at scale. Based on these results, Skulicity replaced its internal forecasting pipeline with TimeGPT",
    solutionNarrative: [
      {
        title: "Deploying TimeGPT inside Microsoft Fabric",
        content:
          "Once TimeGPT proved itself against the internal pipeline, Barrett and Vinit shifted focus to deploying it within Skulicity's Microsoft-centric environment. <span class='highlight-text'>Nixtla worked closely with Skulicity</span> to adapt TimeGPT to these constraints. The team provided custom compressed model artifacts and implemented a lazy model execution strategy, running forecasts efficiently without loading oversized model files into memory. With this approach, Skulicity preserved its existing infrastructure while unlocking significantly faster performance. Throughout implementation, Skulicity worked directly with Nixtla's technical team, including hands-on involvement from leadership, who delivered <span class='highlight-text'>responsive support and deep technical expertise</span> in adapting TimeGPT to Skulicity's environment",
      },
      {
        title: "Scaling forecasting workloads and feature complexity",
        content:
          "Once deployed, TimeGPT became the backbone of Skulicity's forecasting workflows. The platform now processes approximately <span class='highlight-text'>500,000 unique IDs per pipeline run</span> and executes forecasts three times per week, supporting ongoing replenishment and planning decisions across customers. Training and inference that previously took 2 to 4 hours per client now complete in <span class='highlight-text'>less than an hour for select workloads</span>. At the same time, Skulicity expanded the scope of its forecasting models. What began as a limited feature set grew from approximately <span class='highlight-text'>10 input features to nearly 40</span>, increasing model sophistication without requiring additional infrastructure or longer runtimes. This allowed the team to improve forecast quality while continuing to operate within the same production constraints",
      },
      {
        title: "Translating performance gains into business impact",
        content:
          "Beyond technical performance, Skulicity significantly <span class='highlight-text'>lowered cloud costs by 50% in a time-based billing environment</span> while improving its ability to serve customers operating in volatile retail categories. Faster forecasting cycles allow the team to respond quickly to data changes, iterate without long delays, and support replenishment decisions with precise timing. The shift to TimeGPT also accelerated time to market. By eliminating the need to further extend and maintain a bespoke forecasting system, Skulicity was able to expand scalable forecasting across customers <span class='highlight-text'>faster than continued internal development would have allowed</span>. TimeGPT also reduced operational complexity. Instead of maintaining large amounts of custom forecasting code, Skulicity relies on Nixtla's documented workflows and APIs. For a lean team, this standardization reduces technical debt and organizational risk, making pipelines easier to maintain, simpler to hand off between team members, and less dependent on specialized time-series expertise. As Nixtla releases new model improvements, Skulicity benefits from <span class='highlight-text'>ongoing performance and accuracy gains</span> without re-architecting systems or retraining models from scratch",
      },
    ],
    solutionPoints: [
      "Deployed TimeGPT with <span class='highlight-text'>custom compressed model artifacts</span> and lazy execution strategy to work within Microsoft Fabric constraints",
      "Expanded from ~10 to <span class='highlight-text'>nearly 40 input features</span> without requiring additional infrastructure or longer runtimes",
      "<span class='highlight-text'>Standardized forecasting workflows</span> using Nixtla's APIs, reducing technical debt and making pipelines easier to maintain",
    ],
    solutionImage: "",
  },
  testimonial: {
    quote:
      '"The biggest breakthrough for us was overcoming our deployment constraints without changing our environment. That <span class="testimonial-highlight">flexibility</span> made it possible to scale forecasting without rebuilding everything from the ground up"',
    authorName: "Vinit Agrharkar",
    authorTitle: "Data Engineer Intern",
    authorImage: "/img/customers/success-stories/skulicity.webp",
  },
  businessOutcomes: {
    badge: "MEASURABLE IMPACT",
    sectionTitle: "Business Outcomes",
    sectionDescription:
      "Transforming forecasting performance and accelerating time to market",
    outcomes: [
      {
        title: "Faster Forecasting Cycles",
        description:
          "A <span class='highlight-text'>50% reduction in runtime</span> enables the team to respond quickly to data changes, iterate without long delays, and support replenishment decisions with precise timing",
        iconPath:
          "M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z",
        bulletPoints: [
          "Training and inference reduced from <span class='highlight-text'>2-4 hours to under 1 hour</span> for select workloads",
          "<span class='highlight-text'>3× weekly forecasting cadence</span> at production scale",
        ],
      },
      {
        title: "Reduced Infrastructure Costs",
        description:
          "Skulicity significantly lowered cloud costs by <span class='highlight-text'>50%</span> in a time-based billing environment while improving its ability to serve customers in volatile retail categories",
        iconPath:
          "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
        bulletPoints: [
          "<span class='highlight-text'>50% reduction in compute costs</span> through optimized runtime",
          "Better resource utilization with expanded feature sets",
        ],
      },
      {
        title: "Accelerated Time to Market",
        description:
          "By eliminating the need to maintain a bespoke forecasting system, Skulicity expanded scalable forecasting across customers <span class='highlight-text'>faster than continued internal development</span> would have allowed",
        iconPath:
          "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
        bulletPoints: [
          "Reduced technical debt with <span class='highlight-text'>standardized workflows</span>",
          "Easier handoffs between team members without specialized time-series expertise",
        ],
      },
    ],
  },
  implementationTimeline: {
    sectionTitle: "Implementation Timeline",
    sectionDescription:
      "A collaborative approach to adapt TimeGPT to Microsoft Fabric constraints",
    timelineSteps: [
      {
        phase: "Evaluation",
        title: "Cross-Validation Testing",
        description:
          "Evaluated TimeGPT against existing pipeline across forecast accuracy, compute time, and solution complexity—TimeGPT outperformed on all three dimensions",
      },
      {
        phase: "Deployment",
        title: "Microsoft Fabric Integration",
        description:
          "Worked directly with Nixtla's technical team to implement custom compressed model artifacts and lazy execution strategy within Fabric's constraints",
      },
      {
        phase: "Expansion",
        title: "Feature Enhancement",
        description:
          "Expanded from ~10 to nearly 40 input features, improving forecast quality while maintaining production performance",
      },
      {
        phase: "Ongoing",
        title: "Continuous Improvement",
        description:
          "Rolling out multivariate forecasting from TimeGPT 2.1 release to enable time series to learn from related signals across datasets",
      },
    ],
  },
  lookingAhead: {
    sectionTitle: "Looking ahead",
    paragraphs: [
      "With TimeGPT now embedded in production, Skulicity has established a <span class='highlight-text'>forecasting foundation that supports frequent, large-scale execution</span> without the operational drag of long runtimes or rising infrastructure costs",
      "Looking ahead, Skulicity is expanding its use of TimeGPT. The team is rolling out <span class='highlight-text'>multivariate forecasting from the 2.1 release</span>, which allows individual time series to learn from related signals across the dataset. Early results point to meaningful improvements in forecast quality, and Skulicity plans to continue prioritizing advanced modeling features to support more complex forecasting scenarios",
    ],
  },
  closingTestimonial: {
    quote:
      '"TimeGPT gives us the confidence to run forecasting at the scale our customers need, without the operational drag we faced before. It\'s become a <span class="testimonial-highlight">core part of how we deliver value</span>"',
    authorName: "Barrett Layman",
    authorTitle: "Co-Founder, Skulicity",
  },
};

export default dataSkulicity;

