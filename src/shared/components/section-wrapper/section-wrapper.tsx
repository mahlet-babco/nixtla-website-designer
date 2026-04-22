import { cn } from "@/shared/lib/utils";

interface SectionWrapperProps {
  compact?: boolean;
  className?: string;
  children: React.ReactNode;
  id?: string;
}

export default function SectionWrapper({
  compact = false,
  className,
  children,
  id,
}: SectionWrapperProps) {
  return (
    <section
      id={id}
      className={cn(
        "relative w-full inner-padding",
        compact
          ? "py-6 md:py-8 lg:py-10"
          : "py-10 md:py-13 lg:py-16 xl:py-20",
        className
      )}
    >
      {children}
    </section>
  );
}
