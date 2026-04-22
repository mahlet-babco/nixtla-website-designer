"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { downloadBrandKitZip } from "./download-brand-kit";
import SectionHeader from "@/shared/components/section-header/section-header";

export default function BrandKitHero() {
  const [isDownloading, setIsDownloading] = useState(false);
  const [status, setStatus] = useState("");

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadBrandKitZip((step) => setStatus(step));
    } catch (err) {
      console.error("Failed to generate brand kit:", err);
    } finally {
      setIsDownloading(false);
      setStatus("");
    }
  };

  return (
    <section id="hero" className="flex flex-col items-start">
      <SectionHeader
        eyebrow="Brand Resources"
        title={
          <>
            Brand &nbsp;
            <span className="font-dot-gothic">Kit</span>
          </>
        }
        description="Everything you need to represent Nixtla. Download logos, explore our typography, colors, and design system."
        as="h1"
        size="h1"
        center={false}
        descriptionClassName="max-w-lg"
      >
        <Button
          variant="primary"
          onClick={handleDownload}
          disabled={isDownloading}
          aria-label="Download full brand kit as ZIP"
          data-track-event="asset_download"
          data-track-label="brand_kit_full_zip"
          data-track-section="brand_kit_hero"
        >
          <Download className="w-4 h-4" />
          {isDownloading ? "Preparing…" : "Download Full Brand Kit"}
        </Button>
      </SectionHeader>
      <div className="pt-6 lg:pt-8 flex flex-col items-start gap-2">
        {status && <p className="eyebrow-sm animate-pulse">{status}</p>}
      </div>
    </section>
  );
}
