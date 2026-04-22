import brandLogos from "@/shared/data/community/brand-logos.json";

interface JobPosition {
  id: string;
  title: string;
  department?: string;
  companyName: string;
  companyLogo?: string;
  location: string;
  locationType?: string;
  employmentType: string;
  experienceLevel?: string;
  postedDate: string;
  salary?: string;
  description?: string;
  featured?: boolean;
  highlight?: string | null;
  perks?: string[];
  url: string;
  status?: string;
}

export const jobPositions: JobPosition[] = [
  {
    id: "1441600972",
    title: "Applied Scientist",
    department: "Data Science",
    companyName: "Zalando",
    companyLogo: "",
    location: "Berlin, DEU",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-20",
    salary: "",
    description:
      "Zalando is hiring for a Applied Scientist - ZEOS Data Science and Algorithms (all genders) in Berlin, DEU. Find more details about the job and how to apply at Built In.",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://builtin.com/job/applied-scientist-zeos-data-science-and-algorithms-all-genders/7718807",
  },
  {
    id: "1433501604",
    title: "Machine Learning Engineer",
    department: "Engineering",
    companyName: "DoorDash",
    companyLogo: "https://static.otta.com/open-graph-images/wttj.jpg",
    location: "Remote",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-14",
    salary: "",
    description:
      "Only matches tailored to your preferences. Only the most exciting, innovative and fast-moving companies.",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://app.welcometothejungle.com/jobs/raASUjdU",
  },
  {
    id: "1426990235",
    title: "Lead Data Scientist",
    department: "Data Science",
    companyName: "ZEISS Group",
    companyLogo: "",
    location: "Bengaluru, Karnataka",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "lead",
    postedDate: "2025-11-09",
    salary: "",
    description: "",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.simplyhired.co.in/job/HDDl1mo1W8VoCKl8nwkZmlAK4c1CQa5-sedmNdQhpiolxP95uCvNtA",
  },
  {
    id: "1426990040",
    title: "Manager Forecasting And Planning Analytics",
    department: "Analytics",
    companyName: "McKesson",
    companyLogo: "https://www.ziprecruiter.com/img/hiring-og-image-2.png",
    location: "Irving, TX",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-09",
    salary: "",
    description:
      "Easy 1-Click Apply Mckesson Medication Management Service Manager, Forecasting And Planning Analytics Full-Time job opening hiring now in Irving, TX. Apply now!",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.ziprecruiter.com/c/McKesson/Job/Service-Manager,-Forecasting-and-Planning-Analytics/-in-Irving,TX?jid=61c7b93fe48ab765",
  },
  {
    id: "1426989929",
    title: "Senior Data Scientist – Predictive Analytics / GenAI",
    department: "Data Science",
    companyName: "ZEISS",
    companyLogo:
      "https://www.stepstone.de/modules/duplo/resources/images/logo/stepstone-logo-facebook.jpg",
    location: "München",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-09",
    salary: "",
    description:
      "Aktuelles Stellenangebot als Senior Data Scientist – Predictive Analytics / GenAI (f/m/x) in München bei der Firma ZEISS",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.stepstone.de/stellenangebote--Senior-Data-Scientist-Predictive-Analytics-GenAI-f-m-x-Muenchen-ZEISS--13267746-inline.html",
  },
  {
    id: "1426973514",
    title: "Remote Roadsurfer/Data Scientist",
    department: "Data Science",
    companyName: "Roadsurfer",
    companyLogo: "https://i.imgur.com/8Ly4tg7.png",
    location: "Remote, Spain",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "mid",
    postedDate: "2025-11-09",
    salary: "",
    description: "Apply for Data Scientist (m/f/d) Position at Roadsurfer",
    featured: false,
    perks: [],
    url: "https://careervault.io/remote/roadsurfer-10800/data/data-scientist-m-f-d-remote-spain-5209677",
  },
  {
    id: "1426971749",
    title: "Senior Staff AI Engineer, Energy Systems",
    department: "Engineering",
    companyName: "Qcells North America",
    companyLogo:
      "https://media.licdn.com/dms/image/v2/D5622AQFgxDLGfZMVYg/feedshare-shrink_480/B56ZpYwAOaKEAY-/0/1762425571012?e=1764201600&v=beta&t=hmyLED4P377Yyvai6pzv6XNwe6xhtAK5xydJK09kxp0",
    location: "Remote",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-09",
    salary: "",
    description:
      "We're looking for a highly skilled Senior Staff AI Engineer to join us. See this and similar jobs on LinkedIn.",
    featured: false,
    perks: [],
    url: "https://www.linkedin.com/jobs/view/senior-staff-ai-engineer-energy-systems-at-qcells-north-america-4321233179/?skipRedirect=true",
  },
  {
    id: "1426962418",
    title: "Service Manager, Forecasting and Planning Analytics",
    department: "Analytics",
    companyName: "McKesson",
    companyLogo:
      "https://tbcdn.talentbrew.com/company/733/v1_0/img/home-page-1600-800-social-media-preview-images-radancy.jpg",
    location: "Richmond, VA",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-09",
    salary: "",
    description:
      "Learn more about applying for Service Manager, Forecasting and Planning Analytics at MCKESSON",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://careers.mckesson.com/en/job/richmond/service-manager-forecasting-and-planning-analytics/733/87869332672",
  },
  {
    id: "1426962093",
    title: "Service Manager, Forecasting and Planning Analytics",
    department: "Analytics",
    companyName: "McKesson",
    companyLogo:
      "https://cdn.getro.com/collections/5ffcad63-cff6-59be-af6d-576f007ccc60-1718902246",
    location: "Remote",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-09",
    salary: "",
    description:
      "We are seeking a Data Science Lead to design and deliver advanced data-driven solutions for supply chain operations. This role combines domain expertise in supply chain management with data science and analytics skills to build predictive models and data products that optimize forecasting, demand planning, and operational efficiency.",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://jobs.massdigitalhealth.org/companies/mckesson/jobs/61404836-service-manager-forecasting-and-planning-analytics",
  },
  {
    id: "1425160594",
    title: "Data Science Engineer 3",
    department: "Data Science",
    companyName: "Amazon",
    companyLogo: "",
    location: "Remote",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-07",
    salary: "",
    description:
      "1. Automated 50+ Excel-based reports into a centralized Quicksight dashboard for India Last Mile (finance, capacity, performance), used daily by 100+ users and saving weekly 9-10 hours of manual reporting effort. 2. Designed and implemented scalable ETL pipelines using Python & AWS Glue to build and manage 20+ Redshift data tables for NA, EU & IN marketplaces - Brand onboarding & Last Mile operations, covering cost, performance, planning, and driver engagement; enabled 50+ cross-functional analysts to generate timely reports and actionable insights across high-volume datasets. 3. Built a predictive tool using MLforecast and Random Forest Regression to forecast vendor listing timelines across product groups, leveraging 10 years of historical data and 10 key features. Achieved 88% prediction accuracy that drove enrollment of 16K+ new brands across NA & EU & optimized vendor outreach prioritization for operations and contributed to a $30M+ uplift in GMS. 4. Developed a route-level deep dive Quicksight dashboard for Middle East & India, identifying detailed inefficiencies/reasons in driver journey time and enabling 56 Cr/year in cost savings by reducing payouts for extended delivery route timings. 5. Engineered a Live Weather Monitoring Engine for Amazon Retail & Fresh, improving last-mile delivery success by 3X during monsoons, leveraging real-time API wherein integrated processed data into RDS and visualized via Quicksight that gives 7-day forecasts & incentive/surge recommendations. 6. Developed a Python-based capacity planning tool for Amazon Fresh & Same-Day Delivery, integrating 20-min live scheduling data via API into RDS Clusters to track block acceptances & cancellations during monsoon, enabling proactive surge planning, improving driver experience & cost savings across 100+ daily users in ops, finance, and audit teams. 7. Implemented a cosine similarity-based model to accurately tag product types for unlisted items onto amazon platform, streamlining operations across NA & EU marketplaces. Achieved 92% tagging accuracy & overall process saved 5 headcounts worth of 22 weekly hours. 8. Designed & launched an intuitive Quicksight dashboard used by 130+ last mile stations across India, providing end-to-end visibility into key quality KPIs (On time deliveries, first day delivery success, bad scans to capture frauds). Enabled leadership and city managers to track performance trends with daily flash reporting and interactive historical views since Jan 2024 that led to 22 Cr of cost savings.",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://jobs.weekday.works/amazon-data-science-engineer-3",
  },
  {
    id: "1419659407",
    title: "Master Thesis Sales Time Series Foundation Models for Forecasting",
    department: "Research",
    companyName: "BMW Group",
    companyLogo:
      "https://www.bmwgroup.jobs/content/dam/grpw/websites/bmwgroup_jobs/job-desc-images/informationtechnology/dataanalytics/BMW-Careers-job-finder-data-analytics-hd.jpg",
    location: "Remote",
    locationType: "remote",
    employmentType: "internship",
    experienceLevel: "entry",
    postedDate: "2025-11-03",
    salary: "",
    description:
      "You will support the implementation of time series foundation models (e.g., Chronos, Time-LLM, TimeGPT) for zero-shot forecasting, including probabilistic outputs. Furthermore, you help to build strong baselines (e.g., ARIMA, gradient boosted trees) and ensure fair, reproducible experiments. In addition, you will engineer temporal and exogenous features, handle seasonality, missing data and outliers. Moreover, you support the application of these methods to an automotive demand forecasting use case. You will also help to document methods, code and results, and contribute to a high-quality thesis and internal report.",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.bmwgroup.jobs/de/en/jobfinder/job-description-copy.172416.html",
  },
  {
    id: "1419659266",
    title:
      "Stage recherche - Évaluation des modèles d'IA générative pour Forecasting de séries temporelles",
    department: "Research",
    companyName: "Orange",
    companyLogo: "https://maps.newsgang.com/hot/13/4017/2821.png",
    location: "Remote",
    locationType: "remote",
    employmentType: "internship",
    experienceLevel: "entry",
    postedDate: "2025-11-03",
    salary: "",
    description:
      "L'objectif principal de ce stage est d'explorer et d'évaluer les modèles de fondation pour le forecasting de séries temporelles. Plus précisément, il s'agit de :- Réaliser un état de l'ar...",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://orange.jobs/jobs/v3/offers/151646?lang=en",
  },
  {
    id: "1417670664",
    title: "Lead Data Science Engineer",
    department: "Engineering",
    companyName: "Dentsu Global Services",
    companyLogo: "",
    location: "Remote",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "lead",
    postedDate: "2025-11-01",
    salary: "",
    description:
      "Posted 8:57:13 AM. Job Description:Job Title: Senior Data Science EngineerAbout The RoleThe Senior Data Science…See this and similar jobs on LinkedIn.",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.linkedin.com/jobs/view/lead-data-science-engineer-at-dentsu-global-services-4312678111/?skipRedirect=true",
  },
  {
    id: "1417663049",
    title: "Lead Data Scientist – Predictive Analytics / GenAI",
    department: "Data Science",
    companyName: "ZEISS",
    companyLogo:
      "https://zeissgroup.wd3.myworkdayjobs.com/en-US/External/assets/logo",
    location: "Bangalore",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "lead",
    postedDate: "2025-11-01",
    salary: "",
    description:
      "Partner with stakeholders to identify, design and evaluate AI solutions by translating complex business challenges into practical ML and GenAI use cases",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://zeissgroup.wd3.myworkdayjobs.com/en-US/External/job/Bangalore/Lead-Data-Scientist---Predictive-Analytics---GenAI_JR_1045196?source=indeed",
  },
  {
    id: "1417661560",
    title: "Service Manager, Forecasting and Planning Analytics",
    department: "Analytics",
    companyName: "McKesson",
    companyLogo:
      "https://socialmediaimages.indeed.com/job/g3/6e7f9d5c357d1636.png",
    location: "Richmond, VA",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-01",
    salary: "",
    description: "",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.indeed.com/viewjob?jk=6e7f9d5c357d1636",
  },
  {
    id: "1417661495",
    title: "Screen Capture Result",
    department: "General",
    companyName: "Unknown",
    companyLogo: "",
    location: "Remote",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "mid",
    postedDate: "2025-11-01",
    salary: "",
    description: "",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.indeed.com/viewjob?jk=6e7f9d5c357d1636",
  },
  {
    id: "1417380221",
    title: "Machine Learning Engineer Forecast Platform",
    department: "Engineering",
    companyName: "Unknown",
    companyLogo: "",
    location: "San Francisco, CA",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-11-01",
    salary: "$119,100 - $175,100",
    description: "",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://executive.jobserve.com/job-in-San-Francisco-California-USA/MACHINE-LEARNING-ENGINEER-FORECAST-PLATFORM-6e8d20eb22f66f5861/",
  },
  {
    id: "1384758617",
    title: "Sr. Machine Learning Engineer, Autobidder",
    department: "Engineering",
    companyName: "Tesla",
    companyLogo: "",
    location: "Palo Alto, CA",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-10-12",
    salary: "",
    description:
      "Tesla is hiring Sr. Machine Learning Engineer, Autobidder. Skills wanted: AWS, Kubernetes, Docker, Machine Learning, Python, Deep Learning. Work locations: Palo Alto, CA.",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://echojobs.io/job/tesla-sr-machine-learning-engineer-autobidder-7mkhq",
  },
  {
    id: "1384758592",
    title: "Senior Data Scientist - Demand Forecasting",
    department: "Data Science",
    companyName: "VOIDS",
    companyLogo:
      "https://cdn.getro.com/collections/21d1bd6c-49e3-5d81-a799-5af7da862936-1717081323",
    location: "Remote",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "senior",
    postedDate: "2025-10-12",
    salary: "",
    description:
      "Raise startup funding and gain critical insight to help launch your business through the startup accelerator and development program at Techstars.",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://jobs.techstars.com/companies/voids/jobs/51020304-senior-data-scientist-demand-forecasting-f-m-d",
  },
  {
    id: "1384757134",
    title: "Principal Data Scientist For Time Series Forecasting",
    department: "Data Science",
    companyName: "Deutsche Telekom Services Europe",
    companyLogo:
      "https://static.licdn.com/aero-v1/sc/h/xlk678jv0tjp79pv10kglzkf",
    location: "Slovakia",
    locationType: "hybrid",
    employmentType: "full-time",
    experienceLevel: "lead",
    postedDate: "2025-10-12",
    salary: "",
    description: "",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.linkedin.com/jobs/view/principal-data-scientist-for-time-series-forecasting-at-deutsche-telekom-services-europe-slovakia-4080777639/?skipRedirect=true&originalSubdomain=sk",
  },
  {
    id: "1383462879",
    title: "Data Scientist",
    department: "Data Science",
    companyName: "Dice",
    companyLogo: "",
    location: "Remote",
    locationType: "remote",
    employmentType: "full-time",
    experienceLevel: "mid",
    postedDate: "2025-10-11",
    salary: "",
    description: "",
    featured: false,
    highlight: null,
    perks: [],
    url: "https://www.linkedin.com/jobs/view/data-scientist-at-jobs-via-dice-4280871260/?skipRedirect=true",
  },
  {
    id: "3897349183",
    title: "Machine Learning Data Scientist, Forecasting",
    companyName: "OpenAI",
    companyLogo:
      "https://upload.wikimedia.org/wikipedia/commons/4/4f/OpenAI_logo_2025.svg",
    location: "San Francisco, CA",
    employmentType: "full-time",
    locationType: "hybrid",
    salary: "$255,000 - $405,000 a year",
    description:
      "1. Build and scale robust forecasting models to predict core business metrics (e.g., user growth, revenue, compute needs) and inform strategic decisions.\n2. Own the end-to-end modeling lifecycle (data preparation, feature engineering, model development, deployment, monitoring) to productionize interpretable forecasts.\n3. Contribute to internal forecasting tools and platforms to enable real-time predictions across OpenAI teams.\n4. Research and evaluate emerging forecasting techniques and tools (e.g., TimeGPT, LLM-based extensions, causal methods) to improve accuracy.\n5. Collaborate with cross-functional teams (Product, Engineering, Finance) to integrate forecasts into planning, experimentation, and decision-making.",
    postedDate: "2025-08-07",
    status: "active",
    url: "https://openai.com/careers/machine-learning-data-scientist-forecasting-san-francisco/",
  },
  {
    id: "3816421669",
    title: "Sr. Machine Learning Engineer, Autobidder",
    companyName: "Tesla",
    companyLogo:
      "https://upload.wikimedia.org/wikipedia/commons/4/43/Tesla_Motors.svg",
    location: "Palo Alto, CA",
    employmentType: "full-time",
    locationType: "on-site",
    salary: "$124,000 - $240,000 a year",
    description:
      "1. Develop and productionize forecasting algorithms for Tesla's Autobidder platform to optimize revenue from battery energy storage in energy markets.\n2. Prototype, evaluate, and deploy models for price and demand forecasting, bidding optimization, and simulation of market outcomes.\n3. Ensure high performance, scalability, and reliability of real-time prediction services in the Autobidder system.\n4. Collaborate with a multidisciplinary team (ML engineers, optimization experts, traders) to iterate on algorithm improvements and integrate operational learnings.\n5. **Preferred:** Familiarity with time-series forecasting libraries such as Nixtla, PyTorch-Forecasting, or Darts.",
    postedDate: "2025-08-30",
    status: "active",
    url: "https://www.tesla.com/careers/search/job/sr-machine-learning-engineer-autobidder-246621",
  },
  {
    id: "6808991450",
    title: "Machine Learning Engineer, Forecast Platform",
    companyName: "DoorDash",
    companyLogo: "",
    location: "Sunnyvale, CA / San Francisco, CA / Seattle, WA",
    employmentType: "full-time",
    locationType: "hybrid",
    salary: "$137,100 - $201,600 a year",
    description:
      "1. Build time-dependent statistical and machine learning models to forecast marketplace dynamics (e.g., matching supply and demand, support ticket volume) and improve operational efficiency.\n2. Own the end-to-end model lifecycle, including feature engineering, model prototyping, experimentation, deployment, and performance monitoring.\n3. Contribute to DoorDash's internal forecasting platform and repository to enable self-service forecasts and scalable prediction services.\n4. Research new tools and techniques in the forecasting space (e.g., TimeGPT and LLM extensions) to enhance model accuracy and capabilities.\n5. Work cross-functionally with engineers, analysts, and product managers to iterate on models that impact millions of users across consumers, dashers, and merchants.",
    postedDate: "2025-10-31",
    status: "finished",
    url: "https://careersatdoordash.com/jobs/machine-learning-engineer-forecast-platform",
  },
  {
    id: "6149374373",
    title: "Principal Engineer – Time-Series Foundation Models",
    companyName: "Analog Devices (Lorenz Labs)",
    companyLogo: "",
    location: "San Jose, CA / Boston, MA",
    employmentType: "full-time",
    locationType: "hybrid",
    salary: "$170,775 - $256,163 a year",
    description:
      "1. Lead the research, design, and training of large-scale time-series foundation models for anomaly detection, forecasting, and physical reasoning across diverse domains.\n2. Develop new model architectures (transformers, diffusion models, neuro-symbolic hybrids) that fuse temporal, spatial, and multimodal sensor data to push the state-of-the-art in time-series AI.\n3. Collaborate with hardware, signal processing, and edge computing teams to optimize and deploy models in real-time, resource-constrained environments.\n4. Publish research in top conferences and work with academic and industry partners to advance time-series AI, mentoring junior researchers in the process.\n5. **Requirements:** Deep expertise in time-series ML (statistical, deep learning, foundation models like Chronos, TimesFM, TimeGPT) and a strong background in optimization and control theory.",
    postedDate: "2025-11-05",
    status: "finished",
    url: "https://careers.analog.com/job/san-jose/principal-engineer-time-series-foundation-models/5348/XXXX",
  },
  {
    id: "5421992130",
    title: "Service Manager, Forecasting and Planning Analytics",
    companyName: "McKesson",
    companyLogo: "",
    location: "Richmond, VA",
    employmentType: "full-time",
    locationType: "on-site",
    salary: "$148,500 - $247,500 a year",
    description:
      "1. Lead strategic supply chain forecasting and demand planning initiatives to improve efficiency, optimize inventory, and enhance service levels across the organization.\n2. Apply advanced forecasting models and analytics (e.g., ARIMA, XGBoost) to predict customer demand, optimize stock levels, and reduce costs while ensuring product availability.\n3. Integrate and leverage technology (ERP systems, data analytics platforms) to improve forecast accuracy, visibility, and data-driven decision making in the supply chain.\n4. Collaborate cross-functionally with sales, finance, IT, and operations teams to align forecasts with business objectives and proactively manage supply chain risks.\n5. **Qualifications:** 12+ years experience (4+ in management) in supply chain or analytics. Strong knowledge of forecasting and inventory optimization. Hands-on experience with forecasting libraries such as Prophet, StatsForecast, and Darts.",
    postedDate: "2025-10-16",
    status: "active",
    url: "https://careers.mckesson.com/us/en/job/Service-Manager-Forecasting-Analytics",
  },
  {
    id: "5612474455",
    title: "Senior Data Scientist, Deep Learning Forecasting",
    companyName: "Couture AI",
    companyLogo: "",
    location: "Bengaluru, India",
    employmentType: "full-time",
    locationType: "on-site",
    salary: "Not disclosed",
    description:
      "1. Design, develop, and deploy state-of-the-art deep learning models for time series forecasting to solve critical business problems at scale.\n2. Lead the end-to-end model development lifecycle: data cleaning and feature engineering, model training (using LSTMs, Transformers, etc.), validation, and deployment to production.\n3. Build scalable forecasting solutions capable of handling large-scale, high-dimensional time series data, including developing new techniques for model evaluation and monitoring.\n4. Utilize and evaluate a variety of time-series forecasting libraries and frameworks (e.g., NeuralForecast, GluonTS, TSAI, Merlion, Prophet, PyTorch Forecasting, Darts) to implement best-in-class models.\n5. Collaborate with data engineers to establish data pipelines and with stakeholders to interpret model results, while staying up-to-date with the latest research in deep learning for forecasting.",
    postedDate: "2025-11-09",
    status: "active",
    url: "https://couture.ai/career/jobs/senior-data-scientist-deep-learning-forecasting/",
  },
  {
    id: "8396314622",
    title: "ML Engineer (Computer Vision + Forecasting)",
    companyName: "GT HQ",
    companyLogo: "",
    location: "Remote (Europe)",
    employmentType: "full-time",
    locationType: "remote",
    salary: "Not disclosed",
    description:
      "1. Design, train, and deploy machine learning models for both computer vision (image/video analysis) and time-series forecasting tasks in various client projects.\n2. Build and maintain cloud-native data pipelines (AWS/GCP/Azure) to handle large-scale video, image, and time-series data for model training and inference.\n3. Develop and optimize forecasting models using statistical and ML techniques (Prophet, ARIMA/SARIMA, LSTM, etc.), including Nixtla's TimeGPT for improved accuracy.\n4. Work with event-driven architectures (e.g., Kafka, Kinesis) to integrate real-time data streams into machine learning pipelines and solutions.\n5. Collaborate with data scientists, product managers, and engineers to deliver scalable AI solutions, and communicate results to stakeholders. **Requirements:** 4+ years ML experience, strong Python skills, and background in CV or forecasting (TimeGPT, XGBoost, etc.).",
    postedDate: "2025-11-15",
    status: "active",
    url: "https://outscal.com/job/ml-engineer-computer-visionforecasting-at-gt-hq-in-europe",
  },
];

export const normalizeUrl = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

export const isValidHttpsUrl = (value: unknown): boolean => {
  const trimmed = normalizeUrl(value);
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:";
  } catch {
    return false;
  }
};

const normalizeCompanyName = (name: string | undefined | null): string => {
  if (!name) return "";

  return name
    .toLowerCase()
    .trim()
    .replace(
      /\s+(inc\.?|corp\.?|corporation|llc|ltd\.?|limited|plc|group|services)$/i,
      ""
    )
    .replace(/\s+(global|international|north america)$/i, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s/g, "");
};

export const searchBrandLogo = (
  companyName: string | undefined | null
): string => {
  if (!companyName) return "";

  const normalizedSearchName = normalizeCompanyName(companyName);

  for (const [, brand] of Object.entries(brandLogos)) {
    if (!brand.name) continue;

    const b = brand as Record<string, unknown>;
    const normalizedBrandName = normalizeCompanyName(brand.name);

    if (normalizedBrandName === normalizedSearchName) {
      return (b.icon || b.light || b.dark || "") as string;
    }

    if (
      normalizedBrandName.includes(normalizedSearchName) ||
      normalizedSearchName.includes(normalizedBrandName)
    ) {
      return (b.icon || b.light || b.dark || "") as string;
    }
  }

  return "";
};

const isValidHexColor = (value: unknown): boolean =>
  typeof value === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);

export const searchBrandPrimaryColor = (
  companyName: string | undefined | null,
  fallback = "#000000"
): string => {
  if (!companyName) return fallback;

  const normalizedSearchName = normalizeCompanyName(companyName);
  if (!normalizedSearchName) return fallback;

  for (const brand of Object.values(brandLogos)) {
    if (!brand?.name) continue;

    const b = brand as Record<string, unknown>;
    const normalizedBrandName = normalizeCompanyName(brand.name);

    const matched =
      normalizedBrandName === normalizedSearchName ||
      normalizedBrandName.includes(normalizedSearchName) ||
      normalizedSearchName.includes(normalizedBrandName);

    if (!matched) continue;

    if (isValidHexColor(b.primaryColor)) return b.primaryColor as string;

    const colors = b.colors as Array<{ hex?: string }> | undefined;
    const paletteHex = colors?.find((c) => isValidHexColor(c?.hex))?.hex;
    if (paletteHex) return paletteHex;

    return fallback;
  }

  return fallback;
};
