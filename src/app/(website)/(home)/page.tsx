import CtaTerminal from "@/modules/cta/cta-terminal";
import FeaturesDetail from "@/modules/features/features-detail";
import HeroMain from "@/modules/heros/hero-main";
import Capabilities from "@/modules/home/capabilities";
import ComplianceMedia from "@/modules/home/compliance-media";
import { CustomerTestimonials } from "@/modules/home/customers-testimonials";
import DemoVideo from "@/modules/home/demo-video";
import DeploymentOptions from "@/modules/home/deployment-options";
import { ModelsSection } from "@/modules/home/model-section";
import Pricing from "@/modules/home/pricing-section";
import Stats from "@/modules/home/stats-section";
import SuccessStories from "@/modules/home/success-stories";
import TrustAndSecurity from "@/modules/home/trust-and-security";
import UseCases from "@/modules/home/use-cases";
import ShowcaseCustomers from "@/modules/showcase/showcase-customers";
import { complianceItems } from "@/shared/data/home/compliance";
import { enterpriseEngineItems } from "@/shared/data/home/enterprise-engine";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nixtla | Time Series Forecasting & Anomaly Detection",
  description:
    "Enterprise-grade time series forecasting and anomaly detection. Accurate predictions powered by Nixtla's industry-leading AI solutions.",
};

export default async function SalesPage() {
  return (
    <div>
      <HeroMain />
      <ShowcaseCustomers />
      <Stats />
      <ModelsSection />
      <DemoVideo />
      <FeaturesDetail
        eyebrow="Nixtla's Enterprise Engine"
        title="End to End forecasting solution"
        description="Deploy inside your environment, integrate with your pipelines, and scale from a few series to millions with a single maintained suite."
        descriptionClassName="md:max-w-md"
        columns={2}
        items={enterpriseEngineItems}
      />
      <SuccessStories />
      <DeploymentOptions />
      <CustomerTestimonials />
      <div className="border-t border-border" />
      <UseCases />
      <TrustAndSecurity />
      <FeaturesDetail
        eyebrow="Compliance"
        title="Complete Compliance & Security Readiness"
        description="Stay compliant with privacy and healthcare regulations. Our platform meets GDPR and HIPAA requirements, providing data protection and compliance monitoring for regulated industries."
        titleClassName="md:max-w-lg"
        descriptionClassName="md:max-w-lg"
        variant="inline"
        media={<ComplianceMedia />}
        items={complianceItems}
      />
      <Capabilities />
      <Pricing />
      <CtaTerminal />
    </div>
  );
}
