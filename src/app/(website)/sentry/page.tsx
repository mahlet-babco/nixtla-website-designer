import type { Metadata } from "next";
import SentryExample from "./sentry-example";

export const metadata: Metadata = {
  title: "Sentry Test",
  description: "Sentry integration test page.",
};

export default function SentryPage() {
  return <SentryExample />;
}
