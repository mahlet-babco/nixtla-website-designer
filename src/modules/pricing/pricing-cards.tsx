import Image from "next/image";
import Link from "next/link";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import SectionHeader from "@/shared/components/section-header/section-header";
import type { PricingData, PricingPlan } from "@/shared/data/pricing";

/* ── Single pricing card ── */

function PricingCard({ plan }: { plan: PricingPlan }) {
  const isDark = plan.theme === "dark";

  return (
    <div className={cn("pricing__card", isDark && "pricing__card--dark")}>
      <div className="pricing__header">
        <h4 className="pricing__title">{plan.title}</h4>
        {plan.badge && <Badge variant="default">{plan.badge}</Badge>}
      </div>
      <p className="pricing__body">{plan.subtitle}</p>

      <p className="pricing__eyebrow eyebrow-sm">{plan.featuresLabel}</p>

      <ul>
        {plan.features.map((feature) => (
          <li
            key={feature}
            className={cn(
              "pricing__feature",
              isDark && "pricing__feature--dark"
            )}
          >
            <Image
              className={isDark ? "pricing__check--inverted" : "pricing__check"}
              src="/img/check-black.svg"
              alt="Check"
              width={16}
              height={16}
            />
            <p className="pricing__bullet">{feature}</p>
          </li>
        ))}
      </ul>

      <Link
        href={plan.cta.href}
        data-track-event={plan.tracking.event}
        data-track-label={plan.tracking.label}
        data-track-section={plan.tracking.section}
      >
        <Button className="pricing__cta" variant={plan.cta.variant}>
          {plan.cta.label}
        </Button>
      </Link>
    </div>
  );
}

/* ── Main module ── */

export default function PricingCards({
  dataPricing,
}: {
  dataPricing: PricingData;
}) {
  return (
    <section>
      <SectionHeader
        eyebrow={dataPricing.eyebrow}
        title={dataPricing.title}
        as="h3"
        size="h3"
        center={false}
      />
      <div className="pricing__grid module__spacing-top">
        {dataPricing.plans.map((plan) => (
          <PricingCard key={plan.title} plan={plan} />
        ))}
      </div>
    </section>
  );
}
