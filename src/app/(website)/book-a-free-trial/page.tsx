import type { Metadata } from "next";
import FormHubspot from "@/modules/forms/form-hubspot";
import { dataFormFreeTrial } from "@/shared/data/forms";

export const metadata: Metadata = {
  title: "Book a Free Trial",
  description:
    "Start your free trial with Nixtla and experience enterprise-grade time series forecasting. Try TimeGPT with your own data.",
  alternates: {
    canonical: "/book-a-free-trial",
  },
  openGraph: {
    title: "Book a Free Trial with Nixtla",
    description:
      "Start your free trial and experience how TimeGPT can transform your forecasting pipeline.",
    url: "https://www.nixtla.io/book-a-free-trial",
  },
};

export default function BookAFreeTrialPage() {
  return <FormHubspot config={dataFormFreeTrial} />;
}
