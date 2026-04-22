import { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { slugify } from "@/shared/utils/slugify";
import { Button } from "@/shared/components/ui/button";

interface TableOfContentsProps {
  article: {
    content?: string;
  } | null;
}

export default function TableOfContents({ article }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // Extract h2 and h3 headings from markdown content
  const headings = useMemo(() => {
    const result = [];
    if (article?.content) {
      const lines = article.content.split("\n");
      for (const line of lines) {
        const h2Match = line.match(/^##\s+(.+)/);
        if (h2Match) {
          result.push({ level: 2, text: h2Match[1] });
        }
      }
    }
    return result;
  }, [article]);

  // Scroll tracking for active heading
  useEffect(() => {
    if (!headings.length) return;
    const handleScroll = () => {
      const headingElements = headings.map((h) =>
        document.getElementById(slugify(h.text))
      );
      const scrollPosition = window.scrollY + 90; // adjust offset for header height
      let currentId = null;
      for (let i = 0; i < headingElements.length; i++) {
        const el = headingElements[i];
        if (el) {
          if (el.offsetTop <= scrollPosition) {
            currentId = el.id;
          }
        }
      }
      setActiveId(currentId);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // set on mount
    return () => window.removeEventListener("scroll", handleScroll);
  }, [article, headings]);

  const handleClick = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      setOpen(false);
      setTimeout(() => {
        const isMobile = window.innerWidth <= 768;
        let yOffset = -80;
        if (isMobile) {
          yOffset = -150;
        }
        const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: "smooth" });
        window.history.replaceState(null, "", `#${id}`);
      }, 100);
    }
  };

  const [open, setOpen] = useState(false);
  const pillScrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll pill bar to keep active item centered
  useEffect(() => {
    if (!activeId || !pillScrollRef.current) return;
    const container = pillScrollRef.current;
    const activeBtn = container.querySelector<HTMLElement>(
      `[data-id="${activeId}"]`
    );
    if (!activeBtn) return;
    const containerCenter = container.offsetWidth / 2;
    const btnCenter = activeBtn.offsetLeft + activeBtn.offsetWidth / 2;
    container.scrollTo({
      left: btnCenter - containerCenter,
      behavior: "smooth",
    });
  }, [activeId]);

  return (
    <>
      {/* md / sm / xs: horizontal scroll pill bar */}
      <div id="table-of-contents-mobile" className="lg:hidden">
        <div
          ref={pillScrollRef}
          className="flex flex-row overflow-x-auto scrollbar-hide gap-3"
        >
          {headings.map((heading) => {
            const id = slugify(heading.text);
            const isActive = id === activeId;
            return (
              <Button
                key={id}
                data-id={id}
                onClick={() => handleClick(id)}
                variant={isActive ? "primary" : "neutral"}
              >
                {heading.text}
              </Button>
            );
          })}
        </div>
      </div>

      {/* lg / xl: original implementation */}
      <div
        className="hidden lg:block sticky z-20 h-10 mx-auto overflow-y-hidden transition-all ease-in-out bg-canvas"
        id="table-of-contents"
        style={{
          height: open ? `${headings.length * 48 + 120}px` : "48px",
          transitionDuration: open ? "300ms" : "100ms",
        }}
      >
        <p className="flex" onClick={() => setOpen(!open)}>
          Table of Contents
          <Image
            src="/img/chevron-down.svg"
            alt="Chevron down"
            width={16}
            height={16}
            className="w-5 h-5 mt-0 transition-all duration-300 ease md:hidden dark:invert"
            style={{
              transform: open ? "rotate(0)" : "rotate(180deg)",
              margin: "2px 0 0 auto",
            }}
          />
        </p>
        <ul>
          {headings.map((heading, idx) => {
            const id = slugify(heading.text);
            const isActive = id === activeId;
            return (
              <li
                key={id}
                className={`cursor-pointer line-clamp-1 pt-9 hover:bg-canvas eyebrow-sm ${
                  isActive ? "font-bold" : "opacity-70"
                }`}
                onClick={() => handleClick(id)}
              >
                <a className="block w-full h-full">/ {heading.text}</a>
              </li>
            );
          })}
        </ul>
      </div>
      <div
        className={`fixed h-screen left-0 top-0 w-screen z-10 hidden lg:block bg-canvas transition-opacity duration-300 ease ${
          open
            ? "opacity-90 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setOpen(false)}
      ></div>
    </>
  );
}
