// @ts-nocheck
"use client";

import * as React from "react";
import { XIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

type CustomSheetProps = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
  className?: string;
  hideClose?: boolean;
};

const CustomSheet = ({
  open,
  onOpenChange,
  children,
  className,
  hideClose = false,
}: CustomSheetProps) => {
  const [isAnimating, setIsAnimating] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      // Small delay to ensure animation plays on open
      setIsAnimating(true);
    } else {
      // Keep visible during close animation (300ms)
      const timer = setTimeout(() => setIsAnimating(false), 300);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onOpenChange?.(false);
    }
  };

  const handleClose = () => {
    onOpenChange?.(false);
  };

  // Handle escape key
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onOpenChange?.(false);
      }
    };

    if (open) {
      document.addEventListener("keydown", handleEscape);
      // Prevent body scroll when sheet is open
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [open, onOpenChange]);

  return (
    <>
      {/* Overlay - always rendered, visibility controlled by CSS */}
      <div
        onClick={handleOverlayClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenChange?.(false);
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Close dialog"
        className={cn(
          "fixed inset-0 z-[100] bg-overlay transition-opacity duration-300 ease-out",
          open && isAnimating
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
        aria-hidden={!open}
        style={{
          visibility: open || isAnimating ? "visible" : "hidden",
        }}
      />

      {/* Sheet Content - always rendered, positioned off-screen when closed */}
      <div
        className={cn(
          "fixed top-1/2 left-1/2 -translate-x-1/2 z-[101]",
          "w-[calc(100vw-1.5rem)] sm:w-[80%] md:w-[70%] lg:w-[60%] xl:w-[50%]",
          "bg-canvas shadow-lg border",
          "transition-all duration-300 ease-out",
          "flex flex-col",
          open && isAnimating
            ? "-translate-y-1/2 scale-100 opacity-100 pointer-events-auto"
            : "-translate-y-1/2 scale-95 opacity-0 pointer-events-none",
          className
        )}
        aria-hidden={!open}
        role="dialog"
        aria-modal="true"
        style={{
          visibility: open || isAnimating ? "visible" : "hidden",
        }}
      >
        {/* Close Button */}
        {!hideClose && (
          <button
            onClick={handleClose}
            className="cursor-pointer absolute opacity-70 p-2 right-4 top-4 transition-opacity z-10 hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none ring-offset-canvas focus:ring-ring"
            aria-label="Close"
          >
            <XIcon className="size-5" />
            <span className="sr-only">Close</span>
          </button>
        )}

        {/* Content - always rendered, resizes to content with padding */}
        <div className="inner-padding overflow-y-auto max-h-[90vh]">
          {children}
        </div>
      </div>
    </>
  );
};

export default CustomSheet;
