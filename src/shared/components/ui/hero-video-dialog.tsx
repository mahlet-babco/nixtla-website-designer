// @ts-nocheck
"use client";

import Image from "next/image";
import { XIcon } from "lucide-react";
import {
  AnimatePresence,
  motion,
  type TargetAndTransition,
} from "motion/react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/shared/lib/utils";

type AnimationStyle =
  | "from-bottom"
  | "from-center"
  | "from-top"
  | "from-left"
  | "from-right"
  | "fade"
  | "top-in-bottom-out"
  | "left-in-right-out";

const animationVariants: Record<
  AnimationStyle,
  {
    initial: TargetAndTransition;
    animate: TargetAndTransition;
    exit: TargetAndTransition;
  }
> = {
  "from-bottom": {
    initial: { y: "100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  },
  "from-center": {
    initial: { scale: 0.5, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 0.5, opacity: 0 },
  },
  "from-top": {
    initial: { y: "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "-100%", opacity: 0 },
  },
  "from-left": {
    initial: { x: "-100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "-100%", opacity: 0 },
  },
  "from-right": {
    initial: { x: "100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  "top-in-bottom-out": {
    initial: { y: "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  },
  "left-in-right-out": {
    initial: { x: "-100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
};

type HeroVideoDialogProps = {
  animationStyle?: AnimationStyle;
  videoSrc: string;
  thumbnailSrc?: string;
  thumbnailAlt?: string;
  className?: string;
  height?: string;
  children?: React.ReactNode;
  triggerAs?: React.ElementType;
};

export function HeroVideoDialog({
  animationStyle = "from-center",
  videoSrc,
  thumbnailSrc = undefined,
  thumbnailAlt = "Video thumbnail",
  className,
  height = "h-[720px]",
  children,
  triggerAs = "button",
}: HeroVideoDialogProps) {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const selectedAnimation = animationVariants[animationStyle];

  useEffect(() => {
    if (!isVideoOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsVideoOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isVideoOpen]);
  const hasCustomTrigger = children !== undefined && children !== null;
  const TriggerTag = triggerAs;
  const triggerProps =
    triggerAs === "button"
      ? { type: "button" as const }
      : { role: "button" as const, tabIndex: 0 };

  return (
    <div className={cn("relative", height, className)}>
      <TriggerTag
        {...triggerProps}
        aria-label="Play video"
        className="bg-transparent border-0 cursor-pointer h-full p-0 relative w-full group"
        onClick={() => setIsVideoOpen(true)}
      >
        {hasCustomTrigger ? (
          <div className="h-full w-full">{children}</div>
        ) : thumbnailSrc ? (
          <Image
            src={thumbnailSrc}
            alt={thumbnailAlt}
            width={1920}
            height={1080}
            className="w-full border shadow-lg transition-all duration-200 ease-out group-hover:brightness-[0.8] h-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-canvas" />
        )}
      </TriggerTag>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isVideoOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (
                    e.key === "Escape" ||
                    e.key === "Enter" ||
                    e.key === " "
                  ) {
                    setIsVideoOpen(false);
                  }
                }}
                onClick={() => setIsVideoOpen(false)}
                exit={{ opacity: 0 }}
                className="fixed flex inset-0 items-center justify-center z-50 bg-overlay"
              >
                <motion.div
                  {...selectedAnimation}
                  transition={{ type: "spring", damping: 30, stiffness: 300 }}
                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                  className="aspect-video max-w-4xl mx-4 relative w-full md:mx-0"
                >
                  <motion.button
                    type="button"
                    aria-label="Close video"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsVideoOpen(false);
                    }}
                    className="absolute border-0 p-2 right-0 ring-0 cursor-pointer text-canvas dark:text-ink text-xl -top-16"
                  >
                    <XIcon className="size-6" />
                  </motion.button>
                  <div className="relative isolate z-1 size-full overflow-hidden border border-canvas dark:border-alt">
                    <iframe
                      src={videoSrc}
                      title="Hero Video player"
                      className="size-full"
                      allowFullScreen
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
