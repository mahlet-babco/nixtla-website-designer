"use client";

import Image from "next/image";
import AwardBadge from "@/shared/components/laurel-wreath-award/award-badge";
import { dataAwards } from "@/shared/data/home/awards";

export default function Awards({ className = "" }) {
  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-24 py-24 lg:py-0 lg:gap-10 w-full items-center justify-center ${className}`}
    >
      {dataAwards.map((award) => (
        <AwardBadge
          key={award.id}
          logo={
            <Image
              src={award.logo.src}
              alt={award.logo.alt}
              width={award.logo.width}
              height={award.logo.height}
              className={award.logo.className}
              loading="lazy"
            />
          }
          title={award.title}
          subtitle={award.subtitle}
        />
      ))}
    </div>
  );
}
