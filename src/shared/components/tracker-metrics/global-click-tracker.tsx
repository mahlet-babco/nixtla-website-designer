"use client";

import { useEffect } from "react";
import { track } from "@/shared/lib/analytics";

export function GlobalClickTracker() {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      const tracked = e.target.closest(
        "[data-track-event]"
      ) as HTMLElement | null;
      if (!tracked) return;

      const event = tracked.dataset.trackEvent;
      if (!event) return;

      const properties: Record<string, string> = {};
      for (const [key, value] of Object.entries(tracked.dataset)) {
        if (key === "trackEvent") continue;
        if (key.startsWith("track")) {
          // camelCase trackLabel → label, trackSection → section
          const propKey =
            key.slice("track".length).charAt(0).toLowerCase() +
            key.slice("track".length + 1);
          properties[propKey] = value ?? "";
        }
      }

      track({ event, properties });
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
