"use client";

import { G2Stars } from "./g2-stars";
import BlurBox from "@/shared/components/blur-box/blur-box";
import SectionHeader from "@/shared/components/section-header/section-header";
import FeaturesSplit from "@/modules/features/features-split";
import { dataG2Rankings } from "@/shared/data/company/g2-rankings";
import type { G2RankingItem } from "@/shared/data/company/g2-rankings";
import G2Medals from "@/shared/components/company/g2-medals";

function G2Grid({ iframe }: { iframe: G2RankingItem["iframe"] }) {
  return (
    <div className="w-[80%] md:w-full md:max-w-xl flex flex-col items-center">
      <BlurBox>
        <div className="w-full aspect-square md:aspect-square md:h-[460px] overflow-hidden relative shadow-sm">
          <iframe
            src={iframe.src}
            id={iframe.id}
            width="100%"
            height="100%"
            frameBorder="0"
            scrolling="no"
            className="h-full w-full"
            title={iframe.title}
          />
        </div>
      </BlurBox>
    </div>
  );
}

export default function CompanyG2DeploymentOptions() {
  return (
    <section>
      {/* G2 Medals + Stars */}
      <div className="pb-15 lg:pb-30 border-b border-border full-bleed inner-padding">
        <SectionHeader
          title="Recognized by G2 across categories"
          eyebrow="G2 Recognition"
          as="h3"
          center={false}
          description="Explore where Nixtla ranks across Predictive Analytics, Enterprise, and Time Series Intelligence."
          descriptionClassName="max-w-lg"
        />
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-10 lg:gap-20 pt-10 lg:pt-12">
          <G2Medals smBorder animated={false} />
          <div className="w-full flex items-center justify-start lg:justify-end">
            <G2Stars />
          </div>
        </div>
      </div>

      {/* G2 Rankings tabs */}
      <div className="full-bleed">
        <FeaturesSplit
          eyebrow="Industry Rankings"
          title="Where we stand on G2"
          description="Ranked #1 in over 10 G2 categories, Nixtla is the top-rated platform for predictive analytics and time series intelligence — rated by real enterprise users."
          items={dataG2Rankings}
          className="pt-12 lg:pt-0"
        >
          {(section) => <G2Grid iframe={section.iframe} />}
        </FeaturesSplit>
      </div>
    </section>
  );
}
