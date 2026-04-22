import type { Metadata } from "next";
import { Check, Heart, MoveRight } from "lucide-react";
import SectionHeader from "@/shared/components/section-header/section-header";
import { Button } from "@/shared/components/ui/button";
import FeaturesStats from "@/modules/features/features-stats";
import CtaMinimal from "@/modules/cta/cta-minimal";
import {
  dataResearchersSteps,
  dataResearchersIncluded,
  dataResearchersInReturn,
  dataResearchersCta,
} from "@/shared/data/researchers";

export const metadata: Metadata = {
  title: "Researchers & Students — Free API Access | Nixtla",
  description:
    "Get up to 10,000 free API calls per month for 6 months for academic research. Full access to TimeGPT models.",
  alternates: {
    canonical: "/researchers-and-students",
  },
};

export default function ResearchersAndStudentsPage() {
  return (
    <>
      {/* Hero */}
      <section>
        <div className="flex flex-col items-center md:items-start justify-center text-center md:text-left">
          <SectionHeader
            eyebrow="For Researchers & Students"
            eyebrowSize="base"
            title={
              <>
                Free API Access
                <br />
                <span className="font-dot-gothic">for Research</span>
              </>
            }
            as="h1"
            center={false}
            description="Get up to 10,000 API calls per month for 6 months — completely free — as long as it's for research purposes."
            descriptionClassName="text-sm md:max-w-md"
          >
            <div className="mt-8">
              <Button>
                <a
                  href="/book-a-free-trial"
                  data-track-event="cta_click"
                  data-track-label="hero_apply_for_access"
                  data-track-section="hero"
                >
                  Apply for Access
                </a>
              </Button>
            </div>
          </SectionHeader>
        </div>
      </section>

      {/* What's Included */}
      <section>
        <div className="full-bleed bg-cover bg-center bg-no-repeat relative bg-[url('/img/backgrounds/bg-chat.webp')]">
          <div className="inner-padding py-16 lg:py-24">
            <div className="mx-auto max-w-3xl">
              <SectionHeader
                eyebrow="What's Included"
                title="Everything you need to get started"
                center
                as="h2"
                className="text-canvas dark:text-alt [&_.eyebrow-sm]:text-canvas/60"
              />
              <div className="mt-10 bg-canvas p-8 lg:mt-12">
                <ul className="space-y-4">
                  {dataResearchersIncluded.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check
                        className="mt-0.5 size-5 shrink-0 text-ink"
                        strokeWidth={1}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 border-l-4 border-accent bg-accent/20 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Heart className="size-4 text-ink" strokeWidth={1} />
                    <span className="eyebrow-sm text-ink">
                      In return, we ask that you
                    </span>
                  </div>
                  <ul className="space-y-2 pl-6">
                    {dataResearchersInReturn.map((item) => (
                      <li
                        key={item}
                        className="list-disc text-sm text-ink-muted"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <FeaturesStats
        eyebrow="How It Works"
        title="Three simple steps"
        stats={dataResearchersSteps}
      />

      {/* Bottom CTA */}
      <CtaMinimal data={dataResearchersCta} />
    </>
  );
}
