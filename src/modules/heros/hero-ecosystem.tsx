"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/shared/components/ui/button";
import SectionHeader from "@/shared/components/section-header/section-header";
import { useDashboardLink } from "@/shared/hooks/use-dashboard-link";
import BlurBox from "@/shared/components/blur-box/blur-box";
import { dataEcosystemStats } from "@/shared/data/ecosystem/ecosystem-hero";

export default function HeroEcosystem() {
  const dashboardLink = useDashboardLink();

  return (
    <section className="relative">
      <div className="hero-ecosystem__grid">
        {/* Left side - Main content */}
        <div className="flex-1">
          <SectionHeader
            eyebrow="Open Source Impact"
            title="Nixtla Ecosystem"
            as="h1"
            size="h2"
            center={false}
            description="Powering time series forecasting across the industry. Explore the open source repositories of leading organizations that depend on Nixtla packages."
            descriptionClassName="md:max-w-md"
          >
            <div className="hero-ecosystem__actions">
              <Link href={dashboardLink} className="h-10">
                <Button aria-label="Start free trial" className="h-full">
                  Free Trial
                </Button>
              </Link>
            </div>
          </SectionHeader>
        </div>

        {/* Right side - Stats */}
        <div className="hero-ecosystem__stats">
          {dataEcosystemStats.map((stat) => (
            <div
              key={stat.title}
              className="hero-ecosystem__stat-item"
            >
              <BlurBox className="shrink-0 p-3">
                <Image
                  src={stat.icon}
                  alt={stat.title}
                  width={36}
                  height={36}
                  className="dark:invert"
                />
              </BlurBox>
              <div>
                <p className="hero-ecosystem__stat-value">{stat.title}</p>
                <p className="hero-ecosystem__stat-body">{stat.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
