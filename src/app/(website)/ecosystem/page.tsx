import type { Metadata } from "next";
import HeroEcosystem from "@/modules/heros/hero-ecosystem";
import ShowcaseFlow from "@/modules/showcase/showcase-flow";
import ShowcaseCommunity from "@/modules/showcase/showcase-community";
import EducationResources from "@/modules/home/education-resources";

export const metadata: Metadata = {
  title: {
    absolute: "Nixtla Ecosystem | Open Source Dependants",
  },
  description:
    "Explore the open source repositories of enterprise organizations using Nixtla's time series forecasting packages",
  alternates: {
    canonical: "/ecosystem",
  },
};

export default function EcosystemPage() {
  return (
    <div>
      <HeroEcosystem />
      <ShowcaseFlow />
      <ShowcaseCommunity
        as="h1"
        size="h2"
        descriptionClassName="mx-auto text-sm"
      />
      <EducationResources />
    </div>
  );
}
