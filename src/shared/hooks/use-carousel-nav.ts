import { useState, useEffect, useCallback } from "react";
import type { EmblaCarouselType } from "embla-carousel";

/**
 * useCarouselNav — Manages Embla carousel navigation state.
 *
 * Tracks whether the carousel can scroll in either direction and exposes
 * stable `scrollPrev` / `scrollNext` callbacks. Automatically syncs on
 * `select` and `reInit` events.
 *
 * @returns `api` / `setApi` — pass `setApi` to `<Carousel setApi={setApi}>`
 * @returns `canScrollPrev` / `canScrollNext` — disable buttons when false
 * @returns `scrollPrev` / `scrollNext` — stable callbacks for button onClick
 * @returns `canScroll` — true when at least one direction is scrollable (useful to hide nav entirely)
 *
 * @example
 * const { setApi, canScroll, ...nav } = useCarouselNav();
 * <Carousel setApi={setApi}>…</Carousel>
 * {canScroll && <CarouselNav {...nav} />}
 */
export function useCarouselNav() {
  const [api, setApi] = useState<EmblaCarouselType | undefined>(undefined);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  useEffect(() => {
    if (!api) return;

    const updateState = () => {
      setCanScrollPrev(api.canScrollPrev());
      setCanScrollNext(api.canScrollNext());
    };

    updateState();
    api.on("select", updateState);
    api.on("reInit", updateState);

    return () => {
      api.off("select", updateState);
      api.off("reInit", updateState);
    };
  }, [api]);

  const scrollPrev = useCallback(() => api?.scrollPrev(), [api]);
  const scrollNext = useCallback(() => api?.scrollNext(), [api]);

  return {
    api,
    setApi,
    canScrollPrev,
    canScrollNext,
    scrollPrev,
    scrollNext,
    /** True when carousel has overflow in at least one direction */
    canScroll: canScrollPrev || canScrollNext,
  };
}
