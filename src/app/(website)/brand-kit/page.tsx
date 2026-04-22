import BackgroundsSection from "@/shared/components/brand-kit/backgrounds-section";
import BrandKitHero from "@/shared/components/brand-kit/brand-kit-hero";
import BrandKitNav from "@/shared/components/brand-kit/brand-kit-nav";
import ColorsSection from "@/shared/components/brand-kit/colors-section";
import LogosSection from "@/shared/components/brand-kit/logos-section";
import SpacingSection from "@/shared/components/brand-kit/spacing-section";
import TypographySection from "@/shared/components/brand-kit/typography-section";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brand Kit | Nixtla",
  description:
    "Download Nixtla brand assets — logos, fonts, colors, backgrounds, and design system reference.",
};

export default function BrandKitPage() {
  return (
    <div>
      <BrandKitHero />
      <BrandKitNav />
      <LogosSection />
      <TypographySection />
      <ColorsSection />
      <SpacingSection />
      <BackgroundsSection />
    </div>
  );
}
