"use client";

import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { links } from "@/shared/lib/links";
import { useDashboardLink } from "@/shared/hooks/use-dashboard-link";
import NixtlaTerminal from "@/shared/components/animations/nixtla-terminal";
import GridLines from "@/shared/components/grid-lines/grid-lines";
import BlurBox from "@/shared/components/blur-box/blur-box";

export default function CtaTerminal() {
  const dashboardLink = useDashboardLink();

  return (
    <section>
      <div className="cta-terminal__grid">
        {/* Left: text + CTAs */}
        <div className="cta-terminal__text">
          <h2 className="cta-terminal__title">
            The Future of Forecasting is{" "}
            <span className="cta-terminal__accent">Autonomous</span>
          </h2>
          <div className="cta-terminal__actions">
            <Link href={dashboardLink}>
              <Button variant="primary">Free Trial</Button>
            </Link>
            <Link href={links.meeting}>
              <Button variant="outline">Schedule a Demo</Button>
            </Link>
          </div>
        </div>

        {/* Right: terminal animation */}
        <GridLines
          id="header2"
          hLines={["12%", "88%"]}
          vLines={["25%", "75%"]}
          className="cta-terminal__visual max-md:vlines-responsive"
        >
          <div className="cta-terminal__visual-inner">
            <BlurBox className="cta-terminal__visual-box" showOutline={false}>
              <NixtlaTerminal />
            </BlurBox>
          </div>
        </GridLines>
      </div>
    </section>
  );
}
