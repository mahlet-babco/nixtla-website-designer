import type { ExpandableListItem } from "@/shared/components/expandable-list/expandable-list";

export const dataCapabilities: ExpandableListItem[] = [
  {
    id: "01",
    title: "Get Started in Seconds",
    description:
      "Zero-shot forecasting and anomaly detection - no training required. Pre-trained foundation models deliver accurate results instantly. Go from evaluation to insights in hours, not months.",
    badges: [
      { label: "Zero-shot", id: "zero-shot" },
      { label: "High Accuracy", id: "accuracy" },
      { label: "Efficient", id: "efficient" },
    ],
  },
  {
    id: "02",
    title: "Build Robust Pipelines",
    description:
      "Design and compare forecasting pipelines with our agentic capabilities. MCP-ready workflow integration combines foundation, neural, and classical models in one unified stack.",
    badges: [
      { label: "Agentic", id: "agentic" },
      { label: "MCP", id: "mcp" },
      { label: "Variety of Models", id: "models" },
    ],
  },
  {
    id: "03",
    title: "Deploy to Production",
    description:
      "Scale to millions of series with production-ready containers and a simple SDK. Your data stays in your environment - secure, compliant, and under your control.",
    badges: [
      { label: "Scalable", id: "scale" },
      { label: "Production Containers", id: "containers" },
      { label: "Python SDK", id: "sdk" },
    ],
  },
  {
    id: "04",
    title: "Enterprise Support",
    description:
      "Direct access to Nixtla practitioners for onboarding, optimization, and continuous improvement. Fine-tune models on your data when you need more accuracy.",
    badges: [
      { label: "Fine-tuning", id: "fine-tuning" },
      { label: "Enterprise SLAs", id: "sla" },
      { label: "Updates and Support", id: "updates" },
    ],
  },
];
