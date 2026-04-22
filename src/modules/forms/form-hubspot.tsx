"use client";

import Image from "next/image";
import SectionHeader from "@/shared/components/section-header/section-header";
import { useHubSpotForm } from "@/shared/hooks/use-hubspot-form";
import { hubspotFormStyles, newsletterFormStyles } from "@/shared/lib/hubspot-form-styles";
import type { HubSpotFormConfig, SocialProofBadge } from "@/shared/data/forms";

const PORTAL_ID = "45906594";
const REGION = "na1";

function FormSocialProof({ badges }: { badges: SocialProofBadge[] }) {
  return (
    <div className="form-hubspot__social-proof">
      {badges.map((badge) => (
        <Image
          key={badge.alt}
          src={badge.src}
          alt={badge.alt}
          width={80}
          height={80}
        />
      ))}
    </div>
  );
}

export default function FormHubspot({ config }: { config: HubSpotFormConfig }) {
  useHubSpotForm({
    portalId: PORTAL_ID,
    formId: config.formId,
    region: REGION,
    target: config.target,
    newForm: config.newForm,
    cssClass: config.cssClass,
    submitButtonClass: config.submitButtonClass,
    onFormReady: config.onFormReady,
  });

  const targetId = config.target.replace("#", "");

  if (config.layout === "newsletter") {
    return (
      <section
        className={`form-hubspot__newsletter ${config.sectionClassName ?? ""}`}
      >
        <SectionHeader
          eyebrow={config.eyebrow}
          title={config.title}
          as="h3"
          size="h3"
          className={config.headerClassName}
        />
        <div className="form-hubspot__newsletter-form">
          <div id={targetId} />
        </div>
        <style dangerouslySetInnerHTML={{ __html: newsletterFormStyles }} />
      </section>
    );
  }

  if (config.layout === "stacked") {
    return (
      <section>
        <SectionHeader
          eyebrow={config.eyebrow}
          title={config.title}
          description={config.description}
          descriptionClassName={config.descriptionClassName}
          center={false}
          as="h1"
          size="h2"
        />
        <div className="form-hubspot__stacked-form">
          <div id={targetId} />
        </div>
        <style dangerouslySetInnerHTML={{ __html: hubspotFormStyles }} />
      </section>
    );
  }

  // Default: split layout (2 columns)
  return (
    <section className="form-hubspot__split">
      <div>
        <SectionHeader
          eyebrow={config.eyebrow}
          title={config.title}
          description={config.description}
          descriptionClassName={config.descriptionClassName}
          center={false}
          as="h1"
          size="h2"
        />
        {config.socialProof?.length ? (
          <FormSocialProof badges={config.socialProof} />
        ) : null}
      </div>
      <div id={targetId} />
      <style dangerouslySetInnerHTML={{ __html: hubspotFormStyles }} />
    </section>
  );
}
