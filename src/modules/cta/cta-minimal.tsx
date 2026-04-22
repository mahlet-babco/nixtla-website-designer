"use client";

import Link from "next/link";
import { MoveRight } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import SectionHeader from "@/shared/components/section-header/section-header";
import { track } from "@/shared/lib/analytics";

export interface CtaMinimalAction {
  label: string;
  /** URL to navigate to. Omit if using onClick. */
  href?: string;
  external?: boolean;
  /** Click handler (e.g. open a modal). Takes priority over href. */
  onClick?: () => void;
  /** Show arrow icon (→) after the label */
  showArrow?: boolean;
  trackEvent?: string;
  trackProperties?: Record<string, string>;
}

export interface CtaMinimalData {
  eyebrow: string;
  title: string;
  description?: string;
  descriptionClassName?: string;
  center?: boolean;
  action: CtaMinimalAction;
}

function ActionButton({ action }: { action: CtaMinimalAction }) {
  const handleClick = () => {
    if (action.trackEvent) {
      track({ event: action.trackEvent, properties: action.trackProperties });
    }
    action.onClick?.();
  };

  const button = (
    <Button
      size="standard"
      onClick={action.onClick ? handleClick : undefined}
      data-track-event={action.trackEvent}
      data-track-label={action.label}
    >
      {action.label}
      {action.showArrow && <MoveRight className="size-4" strokeWidth={1} />}
    </Button>
  );

  if (action.onClick || !action.href) return button;

  return (
    <Link
      href={action.href}
      target={action.external ? "_blank" : undefined}
      rel={action.external ? "noopener noreferrer" : undefined}
      onClick={handleClick}
    >
      {button}
    </Link>
  );
}

export default function CtaMinimal({ data }: { data: CtaMinimalData }) {
  return (
    <section>
      <div className="cta-minimal__wrapper">
        <SectionHeader
          eyebrow={data.eyebrow}
          title={data.title}
          as="h3"
          description={data.description}
          descriptionClassName={data.descriptionClassName}
          center={data.center}
        />
        <div className="cta-minimal__action">
          <ActionButton action={data.action} />
        </div>
      </div>
    </section>
  );
}
