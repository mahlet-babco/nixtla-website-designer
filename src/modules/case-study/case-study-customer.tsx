"use client";

import Image from "next/image";
import { cn } from "@/shared/lib/utils";
import { useHeaderOffset } from "@/shared/hooks/use-header-offset";
import { Badge } from "@/shared/components/ui/badge";
import SectionHeader from "@/shared/components/section-header/section-header";
import StatsList from "@/shared/components/stats-list/stats-list";
import FeaturesStats from "@/modules/features/features-stats";
import FeaturesDetail from "@/modules/features/features-detail";
import Testimonial from "@/shared/components/testimonial/testimonial";
import type { StoryData } from "@/shared/data/stories/types";

interface CaseStudyCustomerProps {
  storyData: StoryData;
  storyIndex: number;
}

/* ── Metrics ── */

function Metrics({
  results,
}: {
  results: { value: string; text: string; description: string }[];
}) {
  const count = results.length;
  const colsClass: Record<number, string> = {
    1: "lg:grid-cols-1",
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
  };

  return (
    <StatsList
      stats={results.map((r) => ({
        keyResult: r.value,
        keyResultCaption: r.text,
        description: r.description,
      }))}
      cols={`grid-cols-1 md:grid-cols-3 ${colsClass[count] ?? "lg:grid-cols-3"}`}
      showDivide
    />
  );
}

/* ── Challenge / Solution ── */

function ChallengeSolution({
  data,
}: {
  data: NonNullable<StoryData["challengeSolution"]>;
}) {
  return (
    <div className="w-full">
      <div id="section1" className="case-study-customer__challenge">
        <div className="case-study-customer__challenge-block">
          <h4>{data.challengeTitle}</h4>
          <p
            className="case-study__body"
            dangerouslySetInnerHTML={{ __html: data.challengeSummary }}
          />
          <ul className="case-study-customer__challenge-list">
            {data.challengePoints.map((point, i) => (
              <li key={i}>
                · <span dangerouslySetInnerHTML={{ __html: point }} />
              </li>
            ))}
          </ul>
        </div>

        <div className="case-study-customer__challenge-block">
          <h4>{data.solutionTitle}</h4>
          <p
            className="case-study__body"
            dangerouslySetInnerHTML={{ __html: data.solutionSummary }}
          />
          <ul className="case-study-customer__solution-list">
            {data.solutionPoints.map((point, i) => (
              <li key={i}>
                · <span dangerouslySetInnerHTML={{ __html: point }} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ── Main module ── */

export default function CaseStudyCustomer({
  storyData,
  storyIndex,
}: CaseStudyCustomerProps) {
  const stickyTop = useHeaderOffset();
  const { hero, companyOverview, challengeSolution } = storyData;

  return (
    <div>
      {/* Hero */}
      <section>
        <div className="case-study-customer__hero-grid">
          <div className="case-study-customer__hero-text">
            <SectionHeader
              eyebrow="Client Success Story"
              eyebrowSize="base"
              title={hero.clientName}
              as="h1"
              size="h2"
              description={
                <span
                  dangerouslySetInnerHTML={{ __html: hero.heroDescription }}
                />
              }
              descriptionClassName="text-sm max-w-xl"
              center={false}
            />
            <div className="case-study-customer__hero-badges">
              {hero.clientIndustry.split(",").map((industry, i) => (
                <Badge key={i} variant="secondary">
                  {industry.trim()}
                </Badge>
              ))}
            </div>
          </div>
          <div
            className="case-study-customer__hero-image"
            style={{
              backgroundImage: `url('/img/customers/backgrounds/bg-customer-${(storyIndex % 6) + 1}.webp')`,
            }}
          >
            <Image
              src={hero.clientLogo}
              alt={hero.clientName}
              width={200}
              height={100}
              className="case-study-customer__hero-logo"
              style={{ width: hero.heroLogoWidth ?? "15rem" }}
            />
          </div>
        </div>
        {storyData.keyResults && (
          <Metrics results={storyData.keyResults.results} />
        )}
      </section>

      {/* About: Sidebar + Content */}
      <section>
        <div className="case-study__layout">
          <aside className={cn("case-study-customer__sidebar", stickyTop)}>
            <Image
              src={companyOverview.backgroundImage}
              alt={hero.clientName}
              width={500}
              height={500}
              className="case-study-customer__sidebar-image"
            />
            {companyOverview.stats && companyOverview.stats.length > 0 && (
              <div>
                <div className="flex flex-col">
                  {companyOverview.stats.map((stat, i) => (
                    <div key={i} className="case-study-customer__sidebar-stat">
                      <h4 className="case-study-customer__sidebar-stat-value">
                        {stat.value}{" "}
                        <span className="case-study-customer__sidebar-stat-label">
                          {stat.label}
                        </span>
                      </h4>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
          <div className="case-study__main">
            <div className="case-study__main-inner">
              <div className="case-study-customer__intro" id="sectionIntro">
                <p className="eyebrow-sm">{companyOverview.sectionTitle}</p>
                <h3
                  dangerouslySetInnerHTML={{
                    __html:
                      companyOverview.subtitle ?? companyOverview.paragraphs[0],
                  }}
                />
                {companyOverview.paragraphs.map((paragraph, i) => (
                  <p
                    className="case-study__body"
                    key={i}
                    dangerouslySetInnerHTML={{ __html: paragraph }}
                  />
                ))}
              </div>
              {challengeSolution && (
                <ChallengeSolution data={challengeSolution} />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Implementation Timeline */}
      {storyData.implementationTimeline && (
        <FeaturesStats
          eyebrow={storyData.implementationTimeline.sectionDescription}
          title="Implementation Timeline"
          stats={storyData.implementationTimeline.timelineSteps.map((step) => ({
            keyResult: `[${step.phase}]`,
            title: step.title,
            description: step.description,
          }))}
          cols="grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
          showDivide
          fullBleed={false}
        />
      )}

      {/* Business Outcomes */}
      {storyData.businessOutcomes && (
        <FeaturesDetail
          eyebrow={storyData.businessOutcomes.sectionDescription}
          title={storyData.businessOutcomes.sectionTitle}
          variant="outcomes"
          items={storyData.businessOutcomes.outcomes.map((o) => ({
            title: o.title,
            bullets: o.bulletPoints,
          }))}
        />
      )}

      {/* Testimonial */}
      {storyData.testimonial?.quote && (
        <section>
          <div className="case-study__testimonial">
            <Testimonial
              className="max-w-3xl mx-auto"
              quote={storyData.testimonial.quote}
              name={storyData.testimonial.authorName ?? ""}
              role={storyData.testimonial.authorTitle ?? ""}
              logo={hero.clientLogo}
              logoAlt={`${hero.clientName} logo`}
              logoWidth={hero.clientLogoWidthPixels ?? 140}
            />
          </div>
          <div className="case-study__testimonial-spacer" />
        </section>
      )}
    </div>
  );
}
