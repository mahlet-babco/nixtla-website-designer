"use client";

import Image from "next/image";
import SectionHeader from "@/shared/components/section-header/section-header";
import { Button } from "@/shared/components/ui/button";
import { Download } from "lucide-react";
import StatsList from "../stats-list/stats-list";

const logos = [
  {
    src: "/img/logo/full-black.svg",
    label: "Full Logo — Light",
    filename: "nixtla-full-black.svg",
    bgStyle: { backgroundColor: "#f6f4f0" },
    textColor: "text-[#222121]",
  },
  {
    src: "/img/logo/full-white.svg",
    label: "Full Logo — Dark",
    filename: "nixtla-full-white.svg",
    bgStyle: { backgroundColor: "#222121" },
    textColor: "text-[#f6f4f0]",
  },
  {
    src: "/img/logo/icon-black.svg",
    label: "Icon — Light",
    filename: "nixtla-icon-black.svg",
    bgStyle: { backgroundColor: "#f6f4f0" },
    textColor: "text-[#222121]",
  },
  {
    src: "/img/logo/icon-white.svg",
    label: "Icon — Dark",
    filename: "nixtla-icon-white.svg",
    bgStyle: { backgroundColor: "#222121" },
    textColor: "text-[#f6f4f0]",
  },
];

const logosRules = [
  {
    keyResult: "01",
    title: "Clear Space",
    description:
      "Always maintain a minimum clear space around the logo equal to the height of the 'N' in Nixtla.",
  },
  {
    keyResult: "02",
    title: "Minimum Size",
    description:
      "The full logo should not be rendered smaller than 120px wide. The icon should not be smaller than 32px.",
  },
  {
    keyResult: "03",
    title: "Don'ts",
    description:
      "Do not stretch, rotate, recolor, add effects, or place the logo on busy backgrounds that reduce legibility.",
  },
];

async function downloadAllLogos() {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  const results = await Promise.allSettled(
    logos.map(async (logo) => {
      const response = await fetch(logo.src);
      if (!response.ok) throw new Error(`Failed to fetch ${logo.filename}`);
      const blob = await response.blob();
      zip.file(logo.filename, blob);
    })
  );

  const succeeded = results.filter((r) => r.status === "fulfilled").length;
  if (succeeded === 0) {
    console.error("All logo downloads failed");
    return;
  }

  const content = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(content);
  const a = document.createElement("a");
  a.href = url;
  a.download = "nixtla-logos.zip";
  a.click();
  URL.revokeObjectURL(url);
}

function downloadSingle(src: string, filename: string) {
  const a = document.createElement("a");
  a.href = src;
  a.download = filename;
  a.click();
}

export default function LogosSection() {
  return (
    <section id="logos">
      <SectionHeader
        eyebrow="Logos"
        title="Our Logos"
        as="h2"
        size="h3"
        center={false}
      >
        <Button
          onClick={() => downloadAllLogos()}
          variant="outline"
          className="gap-2"
          data-track-event="asset_download"
          data-track-label="logo_download_all"
          data-track-section="brand_kit_logos"
        >
          <Download className="w-4 h-4" />
          Download All Logos (.zip)
        </Button>
      </SectionHeader>

      <div className="full-bleed grid grid-cols-1 md:grid-cols-2 mt-10 lg:mt-12 border-t border-l border-border">
        {logos.map((logo) => (
          <div
            key={logo.filename}
            style={logo.bgStyle}
            className="border-b border-r border-border flex flex-col items-center justify-center gap-6 p-12 md:p-16 lg:p-20 relative group"
          >
            <Image
              src={logo.src}
              alt={logo.label}
              width={logo.src.includes("icon") ? 80 : 240}
              height={logo.src.includes("icon") ? 80 : 80}
              className="object-contain"
            />
            <div className={`flex items-center gap-4 ${logo.textColor}`}>
              <span className="eyebrow-sm">{logo.label}</span>
              <button
                onClick={() => downloadSingle(logo.src, logo.filename)}
                className="p-2 border border-current opacity-60 hover:opacity-100 transition-opacity"
                aria-label={`Download ${logo.label}`}
                data-track-event="asset_download"
                data-track-label={`logo_${logo.filename}`}
                data-track-section="brand_kit_logos"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Usage guidelines */}
      <StatsList stats={logosRules} cols="grid-cols-1 md:grid-cols-3" />
    </section>
  );
}
