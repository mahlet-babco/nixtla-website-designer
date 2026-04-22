import Image from "next/image";
import CompanyG2DeploymentOptions from "@/modules/company/company-g2-deployment-options";
import HeroCompany from "@/modules/heros/hero-company";
import SectionHeader from "@/shared/components/section-header/section-header";
import CtaMinimal from "@/modules/cta/cta-minimal";
import ShowcaseCustomers from "@/modules/showcase/showcase-customers";
import { dataCompanyAbout } from "@/shared/data/about/about-company";
import { dataInvestors } from "@/shared/data/company/investors";
import { dataCtaCareers } from "@/shared/data/company/cta-careers";
import AboutCompany from "@/modules/about/about-company";

export const metadata = {
  title: "Company",
  description:
    "Nixtla is a leading time series forecasting company on a mission to democratize state-of-the-art predictive insights. Leveraging machine learning and statistical models, Nixtla provides open-source tools and the TimeGPT platform to help businesses of all sizes reduce uncertainty and make data-driven decisions.",
  alternates: {
    canonical: "/company",
  },
  openGraph: {
    title: "Company",
    description:
      "Learn about Nixtla's mission to democratize time series forecasting. Backed by M12 Microsoft, True Ventures, and trusted by Fortune 500 enterprises.",
    url: "https://www.nixtla.io/company",
  },
};

function InvestorsSection() {
  return (
    <section>
      <SectionHeader
        title="Industry Leading Partners"
        eyebrow="Backed by the best"
        center={false}
        size="h3"
        as="h3"
      />
      <ul
        role="list"
        className="grid grid-cols-1 mx-auto mt-10 border-t border-l md:grid-cols-2 lg:grid-cols-4 lg:mt-12 border-border"
      >
        {dataInvestors.map((investor) => (
          <li
            className="flex justify-center items-center inner-padding py-10 md:py-13 lg:py-16 border-r border-b border-border"
            key={investor.name}
          >
            <Image
              alt={investor.name}
              src={investor.logo}
              className="grayscale brightness-[0.2] dark:invert dark:brightness-50 dark:grayscale"
              style={{ width: investor.logoWidth }}
              width={400}
              height={400}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Company() {
  return (
    <div className="overflow-x-hidden">
      <HeroCompany />
      <AboutCompany data={dataCompanyAbout} />
      <ShowcaseCustomers
        eyebrow="Trusted by Fortune 500, Startups & Academia"
        title="Selected Enterprise Customers"
      />
      <InvestorsSection />
      <div className="my-10 md:my-13 lg:my-16 xl:mt-20 border-t border-border" />
      <CompanyG2DeploymentOptions />
      <CtaMinimal data={dataCtaCareers} />
    </div>
  );
}
