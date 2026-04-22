import Image from "next/image";
import BlurBox from "@/shared/components/blur-box/blur-box";
import Link from "next/link";
import { securityBadges } from "@/shared/data/home/compliance";

export default function ComplianceMedia() {
  return (
    <div
      className="w-full h-[420px] xl:h-auto xl:w-[500px] bg-cover bg-center flex items-center justify-center gap-4"
      style={{
        backgroundImage: "url('/img/backgrounds/bg-compliance.webp')",
      }}
    >
      {securityBadges.map(({ id, alt, lightSrc, darkSrc, href }) => (
        <BlurBox key={id}>
          <Link
            href={href}
            target="_blank"
            prefetch
            rel="noopener noreferrer"
            className="hover:opacity-50 transition-opacity"
          >
            <div className="shrink-0">
              <Image
                unoptimized
                src={lightSrc}
                alt={alt}
                width={96}
                height={120}
                className="w-24 dark:hidden"
              />
              <Image
                unoptimized
                src={darkSrc}
                alt={alt}
                width={96}
                height={120}
                className="w-24 hidden dark:block"
              />
            </div>
          </Link>
        </BlurBox>
      ))}
    </div>
  );
}
