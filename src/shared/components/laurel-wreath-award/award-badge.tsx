"use client";

interface AwardBadgeProps {
  logo: React.ReactNode;
  title: React.ReactNode;
  subtitle: string;
  caption?: string;
  className?: string;
}

export default function AwardBadge({
  logo,
  title,
  subtitle,
  caption,
  className = "",
}: AwardBadgeProps) {
  return (
    <div
      className={`w-full flex flex-col items-center justify-end gap-8 py-0 lg:py-14 inner-padding ${className}`}
    >
      {/* Laurels + Logo row */}
      <div className="flex items-center w-[280px] sm:w-[380px] md:w-full mx-auto px-1">
        <img
          src="/img/laurel-left-white.svg"
          alt=""
          className="h-16 shrink-0"
          aria-hidden="true"
        />
        <div className="flex flex-1 items-center justify-center">{logo}</div>
        <img
          src="/img/laurel-right-white.svg"
          alt=""
          className="h-16 shrink-0"
          aria-hidden="true"
        />
      </div>
      {/* Text below */}
      <div className="text-center">
        <div className="whitespace-nowrap eyebrow-sm">{title}</div>
        <div className="whitespace-nowrap eyebrow-sm">{subtitle}</div>
      </div>
    </div>
  );
}
