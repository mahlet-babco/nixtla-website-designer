"use client";

import FeaturesShowcase from "@/modules/features/features-showcase";
import { dataEducationResources } from "@/shared/data/ecosystem/education-resources";
import { CardContent } from "@/shared/components/content-card/card";
import Image from "next/image";

export default function EducationResources() {
  return (
    <FeaturesShowcase
      isCarousel
      eyebrow="Education & Resources"
      title="Learning"
      description="Books, courses, and tutorials featuring Nixtla packages"
      descriptionClassName="text-sm"
      section="education_resources"
      items={dataEducationResources}
      keyExtractor={(r) => String(r.id)}
      itemClassName="basis-full md:basis-1/2 lg:basis-1/3 flex flex-col pl-0"
      spacing="pt-10 lg:pt-12"
      renderItem={(resource, idx) => (
        <CardContent
          variant="editorial"
          href={resource.url}
          external
          className="flex-1"
          inCarousel
          image={`/img/blog/backgrounds/blog-bg-${(idx % 9) + 1}.webp`}
          mediaHeight="h-[560px]"
          gridLinesId={`education-${idx}`}
          mediaContent={
            <Image
              src={resource.image}
              alt={resource.title}
              fill
              className="object-contain"
            />
          }
          title={resource.title}
          description={resource.description}
          caption={resource.author}
          actionLabel="/EXPLORE+"
          tags={[resource.category]}
        />
      )}
    />
  );
}
