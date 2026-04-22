"use client";

import AutoScroll from "embla-carousel-auto-scroll";
import { Download } from "lucide-react";
import Image from "next/image";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/shared/components/ui/button";
import SectionHeader from "@/shared/components/section-header/section-header";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/shared/components/ui/carousel";
import type { ModelsShowcaseData, ModelLane } from "@/shared/data/models";

/* ── Single auto-scrolling lane ── */

function ModelLaneRow({
  label,
  models,
  speed = 0.5,
  direction = "forward",
}: ModelLane) {
  const duplicated = [...models, ...models];

  return (
    <div className="flex flex-col relative border-t border-border">
      <div className="showcase-models__lane-label">{label}</div>
      <div className="relative ml-48">
        <Carousel
          opts={{ loop: true }}
          plugins={[
            AutoScroll({
              playOnInit: true,
              speed,
              startDelay: 0,
              direction,
            }),
          ]}
        >
          <CarouselContent className="ml-0">
            {duplicated.map((model, index) => (
              <CarouselItem
                key={`${model.description}-${index}`}
                className="basis-auto border-r border-border flex h-16 justify-center min-w-fit px-4 relative w-fit"
              >
                <div className="flex gap-2 items-center justify-center">
                  <Image
                    src={model.image}
                    alt={model.description}
                    className={`shrink-0 dark:grayscale dark:invert ${
                      model.company === "Nixtla" ? "h-5" : "h-8"
                    } object-contain w-12`}
                    width={100}
                    height={100}
                  />
                  <div>
                    <p className="eyebrow-sm whitespace-nowrap">
                      {model.description}
                    </p>
                    <p className="opacity-50 text-xs whitespace-nowrap">
                      {model.company}
                    </p>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
        <div className="absolute inset-y-0 left-0 pointer-events-none w-24 from-canvas bg-linear-to-r to-transparent" />
        <div className="absolute inset-y-0 pointer-events-none right-0 w-24 from-canvas bg-linear-to-l to-transparent" />
      </div>
    </div>
  );
}

/* ── Main module ── */

export default function ShowcaseModels({
  dataModels,
}: {
  dataModels: ModelsShowcaseData;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleActionClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const params = new URLSearchParams(searchParams.toString());
    params.set("waitlistSheet", "true");
    router.replace(`${pathname}?${params.toString()}`);
  };

  return (
    <section>
      <SectionHeader
        eyebrow={dataModels.eyebrow}
        title={dataModels.title}
        description={dataModels.description}
        as="h3"
        center={false}
        titleClassName="md:max-w-xl"
        descriptionClassName="md:max-w-md"
      />

      <div className="showcase-models__lanes-wrapper">
        <div className="showcase-models__lanes">
          {dataModels.lanes.map((lane) => (
            <ModelLaneRow key={lane.label} {...lane} />
          ))}
        </div>
      </div>

      {dataModels.actions.length > 0 && (
        <div className="showcase-models__actions">
          {dataModels.actions.map((action) => (
            <Button
              key={action.label}
              variant="outline"
              onClick={handleActionClick}
            >
              <Download className="h-4 w-4" />
              {action.label}
            </Button>
          ))}
        </div>
      )}
      <div className="showcase-models__divider" />
    </section>
  );
}
