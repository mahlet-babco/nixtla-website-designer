"use client";

import { useEffect, type ReactNode } from "react";
import SectionHeader from "@/shared/components/section-header/section-header";
import CarouselNav from "@/shared/components/carousel-nav/carousel-nav";
import { useMediaQuery } from "@/shared/hooks/use-media-query";
import { useCarouselNav } from "@/shared/hooks/use-carousel-nav";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/shared/components/ui/carousel";
import type { EyebrowSize } from "@/shared/components/section-header/section-header";

const VISIBLE_DESKTOP = 3;

interface FeaturesShowcaseProps<T> {
  /** SectionHeader props */
  eyebrow?: string;
  eyebrowSize?: EyebrowSize;
  title: string;
  description?: string;
  descriptionClassName?: string;
  /** Tracking section name for CarouselNav */
  section: string;
  /** Data items to render */
  items: T[];
  /** Unique key extractor */
  keyExtractor: (item: T, index: number) => string;
  /** Render each item — receives the item and its index */
  renderItem: (item: T, index: number) => ReactNode;
  /** CarouselItem className (default: "features-showcase__item") */
  itemClassName?: string;
  /** Optional content rendered next to the SectionHeader (e.g. G2 badges) */
  headerRight?: ReactNode;
  /** Spacing className between header and carousel (default: "module__spacing-top") */
  spacing?: string;
  /** When true, renders as a carousel. When false (default), renders as a responsive grid. */
  isCarousel?: boolean;
}

export default function FeaturesShowcase<T>({
  eyebrow,
  eyebrowSize,
  title,
  description,
  descriptionClassName,
  section,
  items,
  keyExtractor,
  renderItem,
  itemClassName = "features-showcase__item",
  headerRight,
  spacing = "module__spacing-top",
  isCarousel = false,
}: FeaturesShowcaseProps<T>) {
  const { api, setApi, canScroll, ...nav } = useCarouselNav();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const hasOverflow = items.length > VISIBLE_DESKTOP;

  useEffect(() => {
    if (!isCarousel || !api) return;
    if (isDesktop && !hasOverflow) {
      api.reInit({ watchDrag: false, dragFree: false });
    } else {
      api.reInit({ align: "start", dragFree: true });
    }
  }, [api, isDesktop, hasOverflow, isCarousel]);

  return (
    <section>
      <div className="features-showcase__header">
        {headerRight ? (
          <div className="features-showcase__header-split">
            <SectionHeader
              eyebrow={eyebrow}
              eyebrowSize={eyebrowSize}
              title={title}
              description={description}
              descriptionClassName={descriptionClassName}
              center={false}
            />
            {headerRight}
          </div>
        ) : (
          <SectionHeader
            eyebrow={eyebrow}
            eyebrowSize={eyebrowSize}
            title={title}
            description={description}
            descriptionClassName={descriptionClassName}
            center={false}
          />
        )}
        {isCarousel && canScroll && (
          <CarouselNav
            {...nav}
            section={section}
            className={!hasOverflow ? "lg:hidden" : undefined}
          />
        )}
      </div>

      <div className={spacing}>
        {isCarousel ? (
          isDesktop && !hasOverflow ? (
            <div className="flex">
              {items.map((item, index) => (
                <div key={keyExtractor(item, index)} className="flex-1">
                  {renderItem(item, index)}
                </div>
              ))}
            </div>
          ) : (
            <Carousel opts={{ align: "start", dragFree: true }} setApi={setApi}>
              <CarouselContent className="ml-0">
                {items.map((item, index) => (
                  <CarouselItem
                    key={keyExtractor(item, index)}
                    className={itemClassName}
                  >
                    {renderItem(item, index)}
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          )
        ) : (
          <div className="flex flex-col gap-y-10 lg:flex-row">
            {items.map((item, index) => (
              <div key={keyExtractor(item, index)} className="flex-1">
                {renderItem(item, index)}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
