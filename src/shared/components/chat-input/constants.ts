export const SUGGESTIONS = [
  "Find the best model for my data...",
  "Build a production-ready forecasting pipeline...",
  "Forecast next week's sales...",
];

export interface ScriptItem {
  role: "user" | "assistant";
  content: string;
  chainOfThought?: {
    steps?: { label: string }[];
    tools?: unknown;
  };
}

// TODO: SCRIPT was referenced but never defined in the original JS file (pre-existing bug)
export const SCRIPT: ScriptItem[] = [];

export const AGENT_ENGINES = [
  {
    id: "gpt-5.2",
    name: "GPT-5.2",
    provider: "OpenAI",
    providerSlug: "openai",
  },
  {
    id: "gpt-5-mini",
    name: "GPT-5 Mini",
    provider: "OpenAI",
    providerSlug: "openai",
  },
  {
    id: "claude-sonnet-4.5",
    name: "Claude 4.5 Sonnet",
    provider: "Anthropic",
    providerSlug: "anthropic",
  },
  {
    id: "claude-opus-4.5",
    name: "Claude 4.5 Opus",
    provider: "Anthropic",
    providerSlug: "anthropic",
  },
  {
    id: "gemini-3.0-flash",
    name: "Gemini 3 Flash",
    provider: "Google",
    providerSlug: "google",
  },
];

// Ordered to show company diversity first (one per company), then remaining models
export const TS_MODELS = [
  // First: One model per company (showing diversity)
  {
    id: "timegpt-2.1",
    name: "TimeGPT-2.1",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    id: "chronos2",
    name: "Chronos 2",
    company: "AWS",
    image: "/img/models/company-logos/amazon.svg",
  },
  {
    id: "toto",
    name: "TOTO",
    company: "DataDog",
    image: "/img/models/company-logos/datadog.svg",
  },
  {
    id: "tirex",
    name: "TiRex",
    company: "NX-AI",
    image: "/img/models/company-logos/nxai.svg",
  },
  {
    id: "timesfm-2.5",
    name: "TimesFM 2.5",
    company: "Google",
    image: "/img/models/company-logos/google.svg",
  },
  {
    id: "flowstate-r1",
    name: "FlowState-r1",
    company: "IBM",
    image: "/img/models/company-logos/ibm-logo.svg",
  },
  // Then: Additional Nixtla models
  {
    id: "timegpt-2-pro",
    name: "TimeGPT-2-pro",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    id: "timegpt-2",
    name: "TimeGPT-2",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    id: "timegpt-2-mini",
    name: "TimeGPT-2-mini",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    id: "timegpt-1-long-horizon",
    name: "TimeGPT-1 Long Horizon",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  {
    id: "timegpt-1",
    name: "TimeGPT-1",
    company: "Nixtla",
    image: "/img/logo/icon-black.svg",
  },
  // Then: Additional AWS model
  {
    id: "chronos-bolt-base",
    name: "Chronos-bolt-base",
    company: "AWS",
    image: "/img/models/company-logos/amazon.svg",
  },
];
