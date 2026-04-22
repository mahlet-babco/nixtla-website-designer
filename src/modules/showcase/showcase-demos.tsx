"use client";

import { useEffect } from "react";
import { cn } from "@/shared/lib/utils";
import { HeroVideoDialog } from "@/shared/components/ui/hero-video-dialog";
import ChatInput from "@/shared/components/chat-input";
import BlurBox from "@/shared/components/blur-box/blur-box";
import SectionHeader from "@/shared/components/section-header/section-header";
import CarouselNav from "@/shared/components/carousel-nav/carousel-nav";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { useCarouselNav } from "@/shared/hooks/use-carousel-nav";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/shared/components/ui/carousel";
import type { DemoItem, DemosData } from "@/shared/data/home/demos";
import { CODE_LINES } from "@/shared/data/home/demos";

const GRID_THRESHOLD = 2;

/* ── Shared ChatInput props ── */

function chatInputProps(demo: DemoItem) {
  return {
    staticPrompt: demo.prompt,
    staticModelName: demo.model,
    showModelLogos: false,
    showFrame: true,
    interactive: false,
    maxLines: 6,
  } as const;
}

/* ── Visual: Code file layer ── */

function CodeFileLayer() {
  return (
    <BlurBox>
      <div className="border-b border-border/5 bg-canvas flex gap-1 p-2 shrink-0">
        <div className="h-2 w-2 rounded-full bg-surface" />
        <div className="h-2 w-2 rounded-full bg-surface" />
        <div className="h-2 w-2 rounded-full bg-surface" />
      </div>
      <div className="flex bg-canvas font-mono text-xs">
        <div className="flex flex-col px-3 py-3 text-right text-ink/30 select-none shrink-0">
          {CODE_LINES.map((_, i) => (
            <span key={i} className="leading-5">
              {i + 1}
            </span>
          ))}
        </div>
        <pre className="py-3 pl-4 text-ink/30 overflow-hidden">
          {CODE_LINES.map((line, i) => (
            <div key={i} className="leading-5">
              {line || "\u00A0"}
            </div>
          ))}
        </pre>
      </div>
    </BlurBox>
  );
}

/* ── Visual: Stacked chat inputs ── */

function StackedChatVisual({ demo }: { demo: DemoItem }) {
  return (
    <div className="relative pointer-events-none h-[240px] sm:h-[225px] md:h-[270px] lg:h-[275px] xl:h-[285px] w-full mx-auto mt-0 xl:mt-60 overflow-hidden pt-px">
      <div className="absolute top-px left-0 translate-x-[60px] translate-y-16 z-10 opacity-10 w-[calc(100%-60px)] px-7.5 hidden md:block">
        <ChatInput {...chatInputProps(demo)} />
      </div>
      <div className="absolute top-px left-0 translate-y-8 z-20 opacity-40 w-full px-[60px] hidden md:block">
        <ChatInput {...chatInputProps(demo)} />
      </div>
      <div className="absolute top-px inset-x-0 z-30 w-[95%] mx-auto sm:w-[80%] md:mx-0 md:w-[calc(100%-60px)] md:px-7.5">
        <ChatInput {...chatInputProps(demo)} />
      </div>
    </div>
  );
}

/* ── Visual: Chat with code editor ── */

function ChatWithEditorVisual({ demo }: { demo: DemoItem }) {
  return (
    <div className="relative pointer-events-none h-[240px] sm:h-[275px] md:h-[245px] lg:h-[365px] w-full">
      <div className="absolute md:top-[40px] lg:top-[130px] xl:top-[140px] inset-x-0 z-10 opacity-40 px-[30px] hidden sm:block">
        <CodeFileLayer />
      </div>
      <div className="absolute top-0 inset-x-0 z-30 w-full md:w-[70%] mx-auto lg:translate-y-22 xl:translate-y-20">
        <ChatInput {...chatInputProps(demo)} />
      </div>
    </div>
  );
}

/* ── Visual variant resolver ── */

const VISUALS: Record<
  DemoItem["visual"],
  React.ComponentType<{ demo: DemoItem }>
> = {
  "stacked-chat": StackedChatVisual,
  "chat-with-editor": ChatWithEditorVisual,
};

/* ── Single demo card ── */

function DemoCard({ demo }: { demo: DemoItem }) {
  const Visual = VISUALS[demo.visual] ?? StackedChatVisual;

  return (
    <HeroVideoDialog
      animationStyle="from-center"
      videoSrc={demo.videoSrc}
      className="w-full"
      height="h-[520px] md:h-[560px] lg:h-[620px] xl:h-[720px]"
      triggerAs="div"
    >
      <div
        className={cn(
          "showcase-demos__card",
          "[background-image:var(--bg-light)]"
        )}
        style={{ "--bg-light": `url('${demo.bg}')` } as React.CSSProperties}
      >
        <div className="showcase-demos__card-header">
          <h4 className="showcase-demos__card-title">{demo.title}</h4>
          <div className="showcase-demos__card-action">{demo.actionLabel}</div>
        </div>
        <Visual demo={demo} />
      </div>
    </HeroVideoDialog>
  );
}

/* ── Main module ── */

export default function ShowcaseDemos({
  dataVideos,
}: {
  dataVideos: DemosData;
}) {
  const { api, setApi, canScroll, ...nav } = useCarouselNav();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const useCarousel = dataVideos.demos.length > GRID_THRESHOLD;

  useEffect(() => {
    if (!api) return;
    if (isDesktop && !useCarousel) {
      api.reInit({ watchDrag: false, dragFree: false });
    } else {
      api.reInit({ align: "start", dragFree: true });
    }
  }, [api, isDesktop, useCarousel]);

  return (
    <section>
      <div className="showcase-demos__header">
        <SectionHeader
          eyebrow={dataVideos.eyebrow}
          title={dataVideos.title}
          description={dataVideos.description}
          as="h3"
          center={false}
          descriptionClassName="md:max-w-md"
        />
        {useCarousel && canScroll && <CarouselNav {...nav} section="demos" />}
      </div>

      {useCarousel ? (
        <div className="showcase-demos__carousel">
          <Carousel opts={{ align: "start", dragFree: true }} setApi={setApi}>
            <CarouselContent className="ml-0">
              {dataVideos.demos.map((demo) => (
                <CarouselItem
                  key={demo.title}
                  className="pl-0 basis-full md:basis-1/2 lg:basis-1/2"
                >
                  <DemoCard demo={demo} />
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </div>
      ) : (
        <div className="showcase-demos__grid">
          {dataVideos.demos.map((demo) => (
            <DemoCard key={demo.title} demo={demo} />
          ))}
        </div>
      )}
    </section>
  );
}
