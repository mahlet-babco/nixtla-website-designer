import Image from "next/image";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

/**
 * CarouselNav — Prev / Next arrow buttons for Embla carousels.
 *
 * Pair with `useCarouselNav()` hook which provides all required props.
 * Buttons auto-disable at scroll boundaries and fade via `disabled:opacity-30`.
 *
 * @example
 * const { setApi, canScroll, ...nav } = useCarouselNav();
 * <Carousel setApi={setApi}>…</Carousel>
 * {canScroll && <CarouselNav {...nav} section="success_stories" />}
 */
interface CarouselNavProps {
  /** Stable callback to scroll to previous slide */
  scrollPrev: () => void;
  /** Stable callback to scroll to next slide */
  scrollNext: () => void;
  /** Whether the carousel can scroll backward */
  canScrollPrev: boolean;
  /** Whether the carousel can scroll forward */
  canScrollNext: boolean;
  /** Analytics section name for data-track-section (optional) */
  section?: string;
  /** Additional className for the nav container */
  className?: string;
}

export default function CarouselNav({
  scrollPrev,
  scrollNext,
  canScrollPrev,
  canScrollNext,
  section,
  className,
}: CarouselNavProps) {
  return (
    <div
      className={cn(
        "flex gap-1 shrink-0 items-center justify-center",
        className
      )}
    >
      <Button
        onClick={scrollPrev}
        disabled={!canScrollPrev}
        aria-label="Previous slide"
        variant="primary"
        className="size-7 flex items-center justify-center transition-opacity"
        data-track-event="carousel_navigated"
        data-track-label="prev"
        {...(section && { "data-track-section": section })}
      >
        <Image
          src="/img/arrow-left-carrusel.svg"
          alt="Arrow left"
          width={13}
          height={13}
          className="invert dark:invert-0"
        />
      </Button>
      <Button
        onClick={scrollNext}
        disabled={!canScrollNext}
        aria-label="Next slide"
        variant="primary"
        className="size-7 flex items-center justify-center transition-opacity"
        data-track-event="carousel_navigated"
        data-track-label="next"
        {...(section && { "data-track-section": section })}
      >
        <Image
          src="/img/arrow-right-carrusel.svg"
          alt="Arrow right"
          width={13}
          height={13}
          className="invert dark:invert-0"
        />
      </Button>
    </div>
  );
}
