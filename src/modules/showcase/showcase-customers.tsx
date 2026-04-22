import Image from "next/image";
import Link from "next/link";
import { bottomRow, LogoItem, topRow } from "@/shared/data/logos";
import SectionHeader from "@/shared/components/section-header/section-header";

interface CarouselRowProps {
  logos: LogoItem[];
  direction?: "left" | "right";
}

// CarouselRow: Animated row for logos
const CarouselRow = ({ logos, direction = "left" }: CarouselRowProps) => {
  // Duplicate logos for seamless infinite scroll
  const logosDoubled = [...logos, ...logos];
  return (
    <div className="overflow-hidden w-full">
      <div
        className={`flex animate-carousel-${direction}`}
        style={{ width: "max-content" }}
      >
        {logosDoubled.map((logo, idx) => {
          const content = (
            <>
              <div
                className={`flex items-center justify-center p-4 ${
                  logo.successStory ? "flex-1" : ""
                }`}
              >
                <Image
                  src={"/img/customers/logos/" + logo.src}
                  alt={logo.alt + " logo"}
                  className={`object-contain grayscale ${logo.brightness ?? "brightness-[0.2]"} dark:invert dark:brightness-50 dark:grayscale ${
                    logo.successStory
                      ? "group-hover:opacity-50 transition-opacity"
                      : ""
                  }`}
                  width={200}
                  height={logo.height}
                  style={{ height: logo.height.toString() + "px" }}
                />
              </div>
              {logo.successStory && (
                <div className="showcase-customers__explore-label">
                  /Explore+
                </div>
              )}
            </>
          );

          return logo.successStory ? (
            <Link
              key={logo.src + idx}
              href={`/success-stories/${logo.alt.toLowerCase()}`}
              className="showcase-customers__logo-link"
            >
              {content}
            </Link>
          ) : (
            <div key={logo.src + idx} className="showcase-customers__logo-card">
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ShowcaseCustomers = ({
  title = "Selected Enterprise Customers",
  eyebrow,
}: {
  title?: string;
  eyebrow?: string;
}) => {
  return (
    <section className="flex flex-col relative">
      <SectionHeader eyebrow={eyebrow} title={title} as="h3" center={false} />
      <div className="showcase-customers__carousel">
        <CarouselRow logos={topRow} direction="left" />
        <CarouselRow logos={bottomRow} direction="right" />
      </div>
    </section>
  );
};

export default ShowcaseCustomers;
