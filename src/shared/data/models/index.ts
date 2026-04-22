export interface ModelItem {
  description: string;
  company: string;
  image: string;
}

export interface ModelLane {
  label: string;
  models: ModelItem[];
  speed?: number;
  direction?: "forward" | "backward";
}

export interface ModelsShowcaseData {
  eyebrow: string;
  title: string;
  description: string;
  lanes: ModelLane[];
  actions: { label: string }[];
}

const foundationModels: ModelItem[] = [
  {
    description: "TimesFM 2.5",
    company: "Google",
    image: "/img/models/company-logos/google.svg",
  },
  {
    description: "Chronos 2",
    company: "AWS",
    image: "/img/models/company-logos/amazon.svg",
  },
  {
    description: "ToTo",
    company: "DataDog",
    image: "/img/models/company-logos/datadog.svg",
  },
  {
    description: "TimeGPT-1",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "TimeGPT-2.1",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "TiRex",
    company: "NX-AI",
    image: "/img/models/company-logos/nxai.svg",
  },
  {
    description: "FlowState-r1",
    company: "IBM",
    image: "/img/models/company-logos/ibm-logo.svg",
  },
];

const neuralForecastingModels: ModelItem[] = [
  {
    description: "LSTM",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "RNN",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "TimesNet",
    company: "Tsinghua University",
    image: "/img/models/company-logos/tsinghua-university.svg",
  },
  {
    description: "DeepAR",
    company: "Amazon",
    image: "/img/models/company-logos/amazon.svg",
  },
  {
    description: "NBEATS",
    company: "University of Montreal",
    image: "/img/models/company-logos/montreal-university.svg",
  },
  {
    description: "NHITS",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "TSMixer",
    company: "Google",
    image: "/img/models/company-logos/google.svg",
  },
  {
    description: "TFTransformer",
    company: "Google",
    image: "/img/models/company-logos/google.svg",
  },
  {
    description: "TimeLLM",
    company: "JP Morgan",
    image: "/img/models/company-logos/jpmorgan.svg",
  },
];

const statisticalModels: ModelItem[] = [
  {
    description: "AutoARIMA",
    company: "Monash University",
    image: "/img/models/company-logos/monash-university.svg",
  },
  {
    description: "ETS",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "TBATS",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "MSTL",
    company: "Monash University",
    image: "/img/models/company-logos/monash-university.svg",
  },
  {
    description: "MFLES",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "GARCH",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "Intermittent Demand",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "XGBoost",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    description: "LightGBM",
    company: "Microsoft",
    image: "/img/models/company-logos/microsoft.svg",
  },
  {
    description: "CatBoost",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
];

const dataModels: ModelsShowcaseData = {
  eyebrow: "Nixtla Artificial Intelligence",
  title:
    "An agent that plans, compares and deploys the best forecasting solution for your business.",
  description:
    "+250 models. Including fully maintained and hosted versions of TimeGPT, TimesFM, and Chronos.",
  lanes: [
    {
      label: "Foundation Models",
      models: foundationModels,
      speed: 0.5,
      direction: "forward",
    },
    {
      label: "Neural Models",
      models: neuralForecastingModels,
      speed: 0.5,
      direction: "backward",
    },
    {
      label: "Classical Models",
      models: statisticalModels,
      speed: 0.6,
      direction: "forward",
    },
  ],
  actions: [
    { label: "Add to Cursor" },
    { label: "Add to VS Code" },
    { label: "Add to Claude" },
  ],
};

export default dataModels;
export { foundationModels, neuralForecastingModels, statisticalModels };
