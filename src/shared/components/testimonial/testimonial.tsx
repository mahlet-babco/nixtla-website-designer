/**
 * Testimonial — Single component with variant-driven sizing.
 *
 * Variants:
 * - "featured" — Large quote (h2), used in carousels on the home page
 * - "inline"   — Standard quote (h3), used in case study detail pages
 *
 * Usage:
 * ```tsx
 * <Testimonial
 *   variant="featured"
 *   quote="<p>Amazing product...</p>"
 *   name="Jane Doe"
 *   role="CTO, Acme Inc"
 *   logo="/logo.svg"
 *   logoWidth={120}
 * />
 * ```
 */

import Image from "next/image";
import { cn } from "@/shared/lib/utils";

type TestimonialVariant = "featured" | "inline";

interface TestimonialProps {
  variant?: TestimonialVariant;
  /** Raw HTML quote */
  quote: string;
  /** Author name */
  name: string;
  /** Author role/title */
  role?: string;
  /** Logo image path */
  logo?: string;
  /** Logo alt text */
  logoAlt?: string;
  /** Logo width in px (default: 120) */
  logoWidth?: number;
  className?: string;
}

const QUOTE_SIZE: Record<TestimonialVariant, string> = {
  featured: "text-h2",
  inline: "text-h3",
};

export default function Testimonial({
  variant = "inline",
  quote,
  name,
  role,
  logo,
  logoAlt,
  logoWidth = 120,
  className,
}: TestimonialProps) {
  return (
    <div className={cn("flex flex-col gap-10 lg:gap-13", className)}>
      <h3
        className={QUOTE_SIZE[variant]}
        dangerouslySetInnerHTML={{ __html: quote }}
      />
      <div className="flex gap-8 items-center">
        {logo && (
          <div
            className="h-full relative flex items-center justify-center"
            style={{ width: `${logoWidth}px` }}
          >
            <Image
              src={logo}
              alt={logoAlt ?? `${name} logo`}
              width={logoWidth}
              height={40}
              className="grayscale brightness-[0.4] dark:invert dark:brightness-50 mx-auto object-center object-contain w-full"
            />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <cite className="eyebrow-sm not-italic">{name}</cite>
          {role && <p className="eyebrow-sm">{role}</p>}
        </div>
      </div>
    </div>
  );
}

