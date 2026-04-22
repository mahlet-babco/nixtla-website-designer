"use client";

import { cn } from "@/shared/lib/utils";
import Image from "next/image";
import { useRef, useEffect } from "react";
import { TS_MODELS } from "./constants";
import type { ModelLogosBarProps } from "./types";

const ModelLogosBar = ({ onModelClick }: ModelLogosBarProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0;
    }
  }, []);

  return (
    <div className="flex flex-col gap-1">
      <div className="relative">
        {/* Fade indicator left */}
        <div className="absolute bottom-0 left-0 pointer-events-none top-0 w-8 z-10" />
        <div
          ref={scrollRef}
          className="flex overflow-x-auto bg-canvas"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {TS_MODELS.map((model, index) => (
            <div
              key={model.id}
              className={cn(
                "flex shrink-0 items-center gap-2 px-3 py-1 cursor-pointer hover:bg-hover border-y border-r border-surface",
                index === 0 && "border-l"
              )}
              onClick={onModelClick}
              onKeyDown={(e) => {
                if (!onModelClick) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onModelClick();
                }
              }}
              role="button"
              tabIndex={0}
            >
              <Image
                src={model.image}
                alt={model.company}
                width={16}
                height={16}
                loading="lazy"
                className="h-4 object-contain w-4"
              />
              <span className="text-[14px] whitespace-nowrap font-mono font-light">
                {model.name}
              </span>
            </div>
          ))}
        </div>
        {/* Fade indicator right */}
        <div className="absolute bottom-0 pointer-events-none right-0 top-0 w-8 z-10" />
      </div>
    </div>
  );
};

export default ModelLogosBar;
