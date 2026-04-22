"use client";

import Image from "next/image";
import SectionHeader from "@/shared/components/section-header/section-header";
import { Download } from "lucide-react";

interface BgImage {
  src: string;
  label: string;
}

const backgroundGroups: { title: string; images: BgImage[] }[] = [
  {
    title: "General",
    images: [
      { src: "/img/backgrounds/bg-01.webp", label: "bg-01" },
      { src: "/img/backgrounds/bg-02.webp", label: "bg-02" },
      { src: "/img/backgrounds/bg-03.webp", label: "bg-03" },
      { src: "/img/backgrounds/bg-04.webp", label: "bg-04" },
      { src: "/img/backgrounds/bg-05.webp", label: "bg-05" },
      { src: "/img/backgrounds/bg-08.webp", label: "bg-08" },
      { src: "/img/backgrounds/bg-09.webp", label: "bg-09" },
      { src: "/img/backgrounds/bg-10.webp", label: "bg-10" },
      { src: "/img/backgrounds/bg-11.webp", label: "bg-11" },
      { src: "/img/backgrounds/bg-12.webp", label: "bg-12" },
      { src: "/img/backgrounds/bg-13.webp", label: "bg-13" },
      { src: "/img/backgrounds/bg-14.webp", label: "bg-14" },
      { src: "/img/backgrounds/bg-15.webp", label: "bg-15" },
      { src: "/img/backgrounds/bg-16.webp", label: "bg-16" },
      { src: "/img/backgrounds/bg-17.webp", label: "bg-17" },
    ],
  },
  {
    title: "Chat & Terminal",
    images: [
      { src: "/img/backgrounds/bg-chat.webp", label: "bg-chat" },
      { src: "/img/backgrounds/bg-chat-dark.webp", label: "bg-chat-dark" },
      { src: "/img/backgrounds/bg-terminal.webp", label: "bg-terminal" },
      {
        src: "/img/backgrounds/bg-terminal-dark.webp",
        label: "bg-terminal-dark",
      },
    ],
  },
  {
    title: "Carousel",
    images: [
      {
        src: "/img/backgrounds/bg-carousel-1.webp",
        label: "bg-carousel-1",
      },
      {
        src: "/img/backgrounds/bg-carousel-2.webp",
        label: "bg-carousel-2",
      },
      {
        src: "/img/backgrounds/bg-carousel-3.webp",
        label: "bg-carousel-3",
      },
    ],
  },
  {
    title: "Use Cases",
    images: [
      {
        src: "/img/backgrounds/bg-use-case-1.webp",
        label: "bg-use-case-1",
      },
      {
        src: "/img/backgrounds/bg-use-case-2.webp",
        label: "bg-use-case-2",
      },
      {
        src: "/img/backgrounds/bg-use-case-3.webp",
        label: "bg-use-case-3",
      },
    ],
  },
];

function downloadImage(src: string, filename: string) {
  const a = document.createElement("a");
  a.href = src;
  a.download = filename;
  a.click();
}

export default function BackgroundsSection() {
  return (
    <section id="backgrounds">
      <SectionHeader
        eyebrow="Backgrounds"
        title="Background Textures"
        as="h2"
        size="h3"
        center={false}
      />

      {backgroundGroups.map((group) => (
        <div key={group.title} className="mt-10 lg:mt-12">
          <p className="eyebrow-sm text-ink-muted mb-6">{group.title}</p>
          <div className="full-bleed grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-border">
            {group.images.map((image) => (
              <div
                key={image.label}
                className="border-b border-r border-border group relative overflow-hidden"
              >
                <div className="aspect-video relative">
                  <Image
                    src={image.src}
                    alt={image.label}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>
                <div className="flex items-center justify-between inner-padding py-3 border-t border-border">
                  <span className="eyebrow-sm">{image.label}</span>
                  <button
                    onClick={() =>
                      downloadImage(image.src, `${image.label}.webp`)
                    }
                    className="p-2 border border-border opacity-60 hover:opacity-100 transition-opacity"
                    aria-label={`Download ${image.label}`}
                    data-track-event="asset_download"
                    data-track-label={`bg_${image.label}`}
                    data-track-section="brand_kit_backgrounds"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
