import type { Metadata } from "next";
import FormHubspot from "@/modules/forms/form-hubspot";
import { dataFormBookACall } from "@/shared/data/forms";

export const metadata: Metadata = {
  title: "Book a Call",
  description:
    "Schedule a meeting with Nixtla to learn more about our enterprise time series forecasting solutions. Get a personalized demo of TimeGPT.",
  alternates: {
    canonical: "/book-a-call",
  },
  openGraph: {
    title: "Book a Call with Nixtla",
    description:
      "Schedule a meeting to learn how TimeGPT can transform your forecasting pipeline.",
    url: "https://www.nixtla.io/book-a-call",
  },
};

export default function BookACallPage() {
  return <FormHubspot config={dataFormBookACall} />;
}
