"use client";

import { useRef, useState, useEffect, type ReactNode } from "react";

/**
 * Fixed-background hero that stays pinned behind the page content.
 * Content scrolls up and covers the hero with a natural parallax effect.
 *
 * Usage:
 * ```tsx
 * <HeroFixed>
 *   <p className="eyebrow">Section</p>
 *   <h1>Title</h1>
 * </HeroFixed>
 * ```
 */

interface HeroFixedProps {
  children: ReactNode;
  /** Extra classes on the fixed header element */
  className?: string;
}

export default function HeroFixed({ children, className }: HeroFixedProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setHeaderHeight(entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header
        ref={headerRef}
        className={`hero-fixed__header ${className ?? ""}`}
      >
        <section>
          <div className="hero-fixed__content">{children}</div>
        </section>
      </header>

      {/* Spacer — reserves the exact height the fixed header occupies */}
      <div aria-hidden style={{ height: headerHeight }} />
    </>
  );
}
