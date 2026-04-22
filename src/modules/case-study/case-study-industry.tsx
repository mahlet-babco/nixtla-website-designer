"use client";

import Image from "next/image";
import { cn } from "@/shared/lib/utils";
import { useHeaderOffset } from "@/shared/hooks/use-header-offset";
import Breadcrumbs from "@/shared/components/breadcrumbs/breadcrumbs";
import SectionHeader from "@/shared/components/section-header/section-header";
import StatsList from "@/shared/components/stats-list/stats-list";
import DataTable from "@/shared/components/table/table";
import type {
  IndustryCaseStudy,
  IndustrySection,
} from "@/shared/data/industries/types";

interface CaseStudyIndustryProps {
  dataIndustry: IndustryCaseStudy;
}

/* ── Sidebar field ── */
function SidebarField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="eyebrow-sm">{label}</p>
      <p className="case-study-industry__sidebar-field-value">{value}</p>
    </div>
  );
}

/* ── Numbered bullet list ── */
function BulletList({
  bullets,
}: {
  bullets: NonNullable<IndustrySection["bullets"]>;
}) {
  return (
    <div className="flex flex-col">
      {bullets.map((item) => (
        <div key={item.n} className="case-study-industry__bullet-item">
          <span className="case-study__label">[{item.n}]</span>
          <div className="case-study-industry__bullet-content">
            <p className="case-study__title">{item.title}</p>
            <p className="case-study__body">{item.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Content section renderer ── */
function ContentSection({
  section,
  comparisonTable,
  companiesTable,
}: {
  section: IndustrySection;
  comparisonTable?: IndustryCaseStudy["comparisonTable"];
  companiesTable?: IndustryCaseStudy["companiesTable"];
}) {
  return (
    <div className="w-full">
      <div id={section.id} className="case-study__prose">
        <h4>{section.title}</h4>

        {section.paragraphs.map((p, i) => (
          <p key={i} dangerouslySetInnerHTML={{ __html: p }} />
        ))}

        {section.image && (
          <Image
            src={section.image.src}
            alt={section.image.alt}
            className="case-study-industry__section-image"
            width={1024}
            height={524}
          />
        )}

        {section.bullets && <BulletList bullets={section.bullets} />}

        {section.outcomes && (
          <>
            {section.outcomesTitle && <h5>{section.outcomesTitle}</h5>}
            <ul className="case-study-industry__outcomes-list">
              {section.outcomes.map((outcome, i) => (
                <li key={i} dangerouslySetInnerHTML={{ __html: outcome }} />
              ))}
            </ul>
            {comparisonTable && (
              <DataTable
                columns={comparisonTable.columns}
                rows={comparisonTable.rows}
                className="case-study__table-spacing--lg"
              />
            )}
          </>
        )}

        {companiesTable && (
          <DataTable
            columns={companiesTable.columns}
            rows={companiesTable.rows}
            className="case-study__table-spacing"
          />
        )}
      </div>
    </div>
  );
}

function Hero({ hero }: { hero: IndustryCaseStudy["hero"] }) {
  return (
    <div>
      <SectionHeader
        eyebrow={<Breadcrumbs paths={hero.breadcrumbs} />}
        title={hero.title}
        as="h1"
        size="h2"
        titleClassName="md:max-w-2xl"
        description={hero.description}
        descriptionClassName="text-sm md:max-w-lg"
        center={false}
      />
      <div className="case-study-industry__hero-media">
        <div className="full-bleed">
          <Image
            src={hero.image}
            alt={hero.imageAlt}
            className="case-study-industry__hero-image"
            width={1920}
            height={524}
          />
        </div>
        <StatsList
          stats={hero.stats}
          cols="grid-cols-2 md:grid-cols-4"
          showDivide
          showSpacing={false}
        />
      </div>
    </div>
  );
}

/* ── Main module ── */
export default function CaseStudyIndustry({
  dataIndustry,
}: CaseStudyIndustryProps) {
  const stickyTop = useHeaderOffset();
  const { hero, sidebar, intro, sections, comparisonTable, companiesTable } =
    dataIndustry;

  return (
    <section>
      <Hero hero={hero} />

      <div className="case-study__layout module__spacing-top">
        <aside className={cn("case-study__sidebar", stickyTop)}>
          <div className="case-study__sidebar-grid">
            {sidebar.map((field) => (
              <SidebarField
                key={field.label}
                label={field.label}
                value={field.value}
              />
            ))}
          </div>
        </aside>

        <div className="case-study__main">
          <div className="case-study__main-inner">
            <div className="case-study-industry__intro" id="sectionIntro">
              <h3>{intro.summary}</h3>
              {intro.blocks.map((block) => (
                <div
                  key={block.label}
                  className="case-study-industry__intro-block"
                >
                  <p className="case-study__title">{block.label}</p>
                  <p className="case-study__body">{block.text}</p>
                </div>
              ))}
            </div>
            {sections.map((section, i) => (
              <ContentSection
                key={section.id}
                section={section}
                comparisonTable={section.outcomes ? comparisonTable : undefined}
                companiesTable={
                  i === sections.length - 1 ? companiesTable : undefined
                }
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
