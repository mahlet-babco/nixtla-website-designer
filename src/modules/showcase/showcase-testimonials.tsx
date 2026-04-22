"use client";

import { useCarouselNav } from "@/shared/hooks/use-carousel-nav";
import CarouselNav from "@/shared/components/carousel-nav/carousel-nav";
import Testimonial from "@/shared/components/testimonial/testimonial";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/shared/components/ui/carousel";

export interface TestimonialItem {
  id: string | number;
  quote: string;
  name: string;
  role?: string;
  logo?: string;
  logoAlt?: string;
  logoWidth?: number;
}

interface TestimonialsCarouselProps {
  items: TestimonialItem[];
  showNav?: boolean;
}

export default function TestimonialsCarousel({
  items,
  showNav = true,
}: TestimonialsCarouselProps) {
  const { setApi, canScroll, ...nav } = useCarouselNav();

  if (items.length === 0) return null;

  return (
    <section aria-label="Customer Testimonials">
      <div className="showcase-testimonials__container">
        <Carousel opts={{ align: "center", loop: true }} setApi={setApi}>
          <CarouselContent>
            {items.map((t) => (
              <CarouselItem key={t.id} className="cursor-grab">
                <Testimonial
                  variant="featured"
                  quote={t.quote}
                  name={t.name}
                  role={t.role}
                  logo={t.logo}
                  logoAlt={t.logoAlt}
                  logoWidth={t.logoWidth}
                />
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
        {showNav && canScroll && (
          <CarouselNav
            {...nav}
            section="testimonials"
            className="mt-10 lg:mt-16"
          />
        )}
      </div>
    </section>
  );
}
