"use client";

import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "../ui/button";

const sections = [
  { id: "logos", label: "Logos" },
  { id: "typography", label: "Typography" },
  { id: "colors", label: "Colors" },
  { id: "spacing", label: "Spacing" },
  { id: "backgrounds", label: "Backgrounds" },
];

export default function BrandKitNav() {
  const [activeSection, setActiveSection] = useState("logos");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );

    for (const section of sections) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const handleClick = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="sticky top-[var(--header-offset)] z-40 bg-canvas border-b border-border">
      <nav
        className="inner-padding flex gap-3 overflow-x-auto py-3"
        aria-label="Brand kit sections"
      >
        {sections.map((section) => (
          <Button
            key={section.id}
            onClick={() => handleClick(section.id)}
            variant={activeSection === section.id ? "primary" : "neutral"}
            data-track-event="navigation_click"
            data-track-label={`brand_kit_nav_${section.id}`}
            data-track-section="brand_kit_nav"
          >
            {section.label}
          </Button>
        ))}
      </nav>
    </div>
  );
}
