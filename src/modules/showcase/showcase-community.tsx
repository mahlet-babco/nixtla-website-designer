"use client";

import Image from "next/image";
import { Marquee } from "@/shared/components/ui/marquee";
import SectionHeader from "@/shared/components/section-header/section-header";
import {
  dataCommunity,
  type CommunityCompany,
  type BrandData,
} from "@/shared/data/community";
import brandLogos from "@/shared/data/community/brand-logos.json";
import type { HeadingLevel } from "@/shared/components/section-header/section-header";

const companies = dataCommunity.filter((c) => c.domain !== null);

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function CompanyLogo({
  company,
  brandData,
}: {
  company: CommunityCompany;
  brandData: BrandData;
}) {
  const domain = extractDomain(company.domain ?? "");
  const brand = brandData?.[domain];
  const src = brand?.light || brand?.dark;

  return (
    <div className="showcase-community__logo">
      {!src ? (
        <span className="eyebrow-sm opacity-70">{company.name}</span>
      ) : (
        <Image
          src={src}
          alt={company.name}
          width={140}
          height={48}
          className="h-10 w-auto max-w-[160px] object-contain"
          unoptimized
        />
      )}
    </div>
  );
}

function CommunityMarquee() {
  const rowSize = Math.ceil(companies.length / 3);
  const firstRow = companies.slice(0, rowSize);
  const secondRow = companies.slice(rowSize, rowSize * 2);
  const thirdRow = companies.slice(rowSize * 2);

  return (
    <div className="relative">
      <Marquee
        className="[--duration:60s] border-b border-border"
        innerClassName="divide-x divide-border border-t"
        joined
        pauseOnHover
      >
        {firstRow.map((company) => (
          <CompanyLogo
            key={company.name}
            company={company}
            brandData={brandLogos}
          />
        ))}
      </Marquee>

      <Marquee
        className="[--duration:60s] border-b border-border"
        innerClassName="divide-x divide-border"
        joined
        reverse
        pauseOnHover
      >
        {secondRow.map((company) => (
          <CompanyLogo
            key={company.name}
            company={company}
            brandData={brandLogos}
          />
        ))}
      </Marquee>

      <Marquee
        className="[--duration:60s]"
        innerClassName="divide-x divide-border border-b"
        joined
        pauseOnHover
      >
        {thirdRow.map((company) => (
          <CompanyLogo
            key={company.name}
            company={company}
            brandData={brandLogos}
          />
        ))}
      </Marquee>
    </div>
  );
}

interface ShowcaseCommunityProps {
  title?: string;
  eyebrow?: string;
  description?: string;
  descriptionClassName?: string;
  as?: HeadingLevel;
  size?: HeadingLevel;
}

const ShowcaseCommunity = ({
  title = "Community",
  eyebrow = "Open Source Users",
  description = "Companies and teams using Nixtla in production",
  descriptionClassName,
  as = "h3",
  size,
}: ShowcaseCommunityProps) => {
  return (
    <section>
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        center={false}
        as={as}
        size={size}
        description={description}
        descriptionClassName={descriptionClassName}
      />
      <div className="showcase-community__marquee">
        <CommunityMarquee />
      </div>
    </section>
  );
};

export default ShowcaseCommunity;
