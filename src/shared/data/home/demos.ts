export interface DemoItem {
  title: string;
  videoSrc: string;
  prompt: string;
  model: string | null;
  bg: string;
  bgDark: string;
  /** Label for the play button */
  actionLabel: string;
  /** Visual variant for the overlay layer */
  visual: "stacked-chat" | "chat-with-editor";
}

export interface DemosData {
  eyebrow: string;
  title: string;
  description: string;
  demos: DemoItem[];
}

export const CODE_LINES = [
  '"""',
  "Train multiple Nixtla models and evaluate with MASE metrics",
  '"""',
  "import pandas as pd",
  "import numpy as np",
  "from functools import partial",
  "from nixtla import NixtlaClient",
  "from utilsforecast.evaluation import evaluate",
  "from utilsforecast.losses import mase",
  "",
  "# Initialize Nixtla client",
  "nixtla_client = NixtlaClient()",
  "",
  "# Load data",
  'print("Loading data...")',
  "train_df = pd.read_parquet('data/train_data.parquet')",
  "test_df = pd.read_parquet('data/test_data.parquet')",
  "",
  "# Convert ds to datetime if needed",
  "train_df['ds'] = pd.to_datetime(train_df['ds'])",
  "test_df['ds'] = pd.to_datetime(test_df['ds'])",
  "",
  'print(f"Train data: {train_df.shape}")',
  'print(f"Test data: {test_df.shape}")',
  "print(f\"Unique IDs in train: {train_df['unique_id'].nunique()}\")",
  "print(f\"Unique IDs in test: {test_df['unique_id'].nunique()}\")",
];

const dataDemos: DemosData = {
  eyebrow: "Product Demo",
  title: "See Nixtla in action",
  description:
    "Watch how our AI forecasting platform helps teams make better decisions with automated, accurate predictions.",
  demos: [
    {
      title: "Winning VN1 Competition with Nixtla AI",
      videoSrc:
        "https://www.youtube.com/embed/mrQV8vUdSGU?si=BVG5yKr_B025xHMO",
      prompt:
        "Generate forecasts for the VN1 forecasting competition using Nixtla, specifically TimeGPT-1 and TimeGPT-1-long-horizon, and also the median ensemble of these two models...",
      model: "Opus 4.5",
      bg: "/img/backgrounds/bg-video-1.webp",
      bgDark: "/img/backgrounds/bg-video-1-dark.webp",
      actionLabel: "/PlaytheVideo+",
      visual: "stacked-chat",
    },
    {
      title: "Nixtla AI <> Cursor Integration",
      videoSrc:
        "https://www.youtube.com/embed/NWfzPxjxq2A?si=Kv8swrDL2AHNyfzJ",
      prompt:
        "Read the Nixtla Time Series Analysis Guide to train timegpt-1, timegpt-2, chronos2, tirex and timesfm-2.5 on the train_data.parquet. The frequency of the data is W-MON. Show me a matrix of the model with mase metrics with the test_data.parquet...",
      model: null,
      bg: "/img/backgrounds/bg-video-2.webp",
      bgDark: "/img/backgrounds/bg-video-2-dark.webp",
      actionLabel: "/PlaytheVideo+",
      visual: "chat-with-editor",
    }
  ],
};

export default dataDemos;
