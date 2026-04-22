"use client";

import { useMemo } from "react";
import dataCustomers from "@/shared/data/stories";
import TestimonialsCarousel from "@/modules/showcase/showcase-testimonials";
import type { TestimonialItem } from "@/modules/showcase/showcase-testimonials";

export function CustomerTestimonials({
  showNav = false,
}: {
  showNav?: boolean;
}) {
  const testimonials: TestimonialItem[] = useMemo(() => {
    return Object.values(dataCustomers)
      .filter((story) => story.testimonial?.quote)
      .map((story, index) => {
        const company = story.hero.clientName ?? "";
        const isIconOnlyLogo = ["lyft"].some((name) =>
          company.toLowerCase().includes(name)
        );
        return {
          id: story.metadata.slug || index,
          quote: story.testimonial.quote ?? "",
          name: story.testimonial.authorName ?? "",
          role: story.testimonial.authorTitle ?? undefined,
          logo: story.hero.clientLogo ?? undefined,
          logoAlt: `${company} logo`,
          logoWidth: isIconOnlyLogo ? 48 : 120,
        };
      });
  }, []);

  return <TestimonialsCarousel items={testimonials} showNav={showNav} />;
}
