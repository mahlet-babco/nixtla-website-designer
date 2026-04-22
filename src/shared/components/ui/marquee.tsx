import * as React from "react";
import { cn } from "@/shared/lib/utils";

type MarqueeProps = React.ComponentProps<"div"> & {
  innerClassName?: string;
  reverse?: boolean;
  pauseOnHover?: boolean;
  vertical?: boolean;
  repeat?: number;
  joined?: boolean;
};

export function Marquee({
  className,
  innerClassName,
  reverse = false,
  pauseOnHover = false,
  children,
  vertical = false,
  repeat = 4,
  joined = false,
  ...props
}: MarqueeProps) {
  return (
    <div
      {...props}
      className={cn(
        "group flex [gap:var(--gap)] overflow-hidden [--duration:40s]",
        joined ? "p-0 [--gap:0px]" : "p-2 [--gap:1rem]",
        {
          "flex-row": !vertical,
          "flex-col": vertical,
        },
        className
      )}
    >
      {Array(repeat)
        .fill(0)
        .map((_, i) => (
          <div
            key={i}
            className={cn(
              joined
                ? "flex shrink-0 justify-start [gap:var(--gap)]"
                : "flex shrink-0 justify-around [gap:var(--gap)]",
              {
                "animate-marquee flex-row": !vertical,
                "animate-marquee-vertical flex-col": vertical,
                "group-hover:[animation-play-state:paused]": pauseOnHover,
                "[animation-direction:reverse]": reverse,
              },
              innerClassName
            )}
          >
            {children}
          </div>
        ))}
    </div>
  );
}
