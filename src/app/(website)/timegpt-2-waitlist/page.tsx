import type { Metadata } from "next";
import FormHubspot from "@/modules/forms/form-hubspot";
import { dataFormTimeGPT2Waitlist } from "@/shared/data/forms";

export const metadata: Metadata = {
  title: "TimeGPT-2 Waitlist",
  description:
    "Join the TimeGPT-2 waitlist for early access to the most advanced time series forecasting API. Zero-shot predictions, automatic anomaly detection, and accurate demand forecasting powered by AI. Get pre-trained foundation model for financial forecasting, sales predictions, and predictive analytics without training data.",
  alternates: {
    canonical: "/timegpt-2-waitlist",
  },
};

export default function WaitlistPage() {
  return <FormHubspot config={dataFormTimeGPT2Waitlist} />;
}
