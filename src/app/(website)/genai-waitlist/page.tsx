import type { Metadata } from "next";
import FormHubspot from "@/modules/forms/form-hubspot";
import { dataFormGenAIWaitlist } from "@/shared/data/forms";

export const metadata: Metadata = {
  title: "GenAI Waitlist",
  description:
    "Join the Nixtla GenAI waitlist for early access to generative AI capabilities for time series analysis. Advanced AI-powered forecasting, anomaly detection, and synthetic data generation for enterprise applications.",
  alternates: {
    canonical: "/genai-waitlist",
  },
};

export default function WaitlistPage() {
  return <FormHubspot config={dataFormGenAIWaitlist} />;
}
