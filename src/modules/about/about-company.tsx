import Image from "next/image";
import SectionHeader from "@/shared/components/section-header/section-header";
import type { AboutData } from "@/shared/data/about/about-company";

/**
 * Two-column layout: title left + paragraphs right, full-bleed image grid below.
 * Grid adapts columns to the number of images (1–4+ cols).
 */

export default function AboutCompany({ data }: { data: AboutData }) {

  return (
    <section className="flex flex-col">
      <div className="about-company__grid">
        <SectionHeader
          eyebrow={data.eyebrow}
          title={data.title}
          as="h4"
          center={false}
        />
        <div className="about-company__paragraphs">
          {data.paragraphs.map((paragraph, i) => (
            <p key={i} className="about-company__body">
              {paragraph}
            </p>
          ))}
        </div>
      </div>
      {data.images.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 about-company__images">
          {data.images.map((img, i) => (
            <div
              key={img.src}
              className={`about-company__image-cell ${i >= 2 ? "hidden lg:block" : ""}`}
            >
              <Image
                alt={img.alt}
                src={img.src}
                fill
                className="object-cover"
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
