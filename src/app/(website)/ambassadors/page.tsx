import type { Metadata } from "next";
import SectionHeader from "@/shared/components/section-header/section-header";
import FeaturesStats from "@/modules/features/features-stats";
import FeaturesAccordion from "@/modules/features/features-accordion";
import CtaMinimal from "@/modules/cta/cta-minimal";
import {
  whatYouDo,
  whatYouGet,
  faqItems,
  ctaData,
} from "@/shared/data/ambassadors";

export const metadata: Metadata = {
  title: "Nixtla Ambassadors",
  description:
    "Host community events to connect with fellow Nixtla enthusiasts. Become a Nixtla Ambassador and help spread the word about our Software.",
  alternates: {
    canonical: "/ambassadors",
  },
};

export default function AmbassadorsPage() {
  return (
    <>
      {/* Hero */}
      <section>
        <SectionHeader
          eyebrow="Nixtla Ambassadors"
          title={
            <>
              Host community events to connect with fellow Nixtla{" "}
              <span className="font-dot-gothic">enthusiasts.</span>
            </>
          }
          as="h1"
          center={false}
        />
      </section>

      {/* What will you do */}
      <FeaturesStats
        eyebrow="Program"
        title="What will you do?"
        stats={whatYouDo}
        cols="grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
        showDivide
      />

      {/* What will you get */}
      <FeaturesStats
        eyebrow="Benefits"
        title="What will you get?"
        stats={whatYouGet}
        cols="grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
        showDivide
      />

      {/* FAQs */}
      <FeaturesAccordion
        eyebrow="FAQs"
        title="You've got questions. We've got answers."
        items={faqItems}
      />

      {/* CTA */}
      <CtaMinimal data={ctaData} />
    </>
  );
}
