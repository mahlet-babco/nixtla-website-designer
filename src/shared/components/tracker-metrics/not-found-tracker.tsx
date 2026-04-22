"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/shared/lib/analytics";

export function NotFoundTracker() {
  const pathname = usePathname();

  useEffect(() => {
    track({
      event: "page_not_found",
      properties: { path: pathname },
    });
  }, [pathname]);

  return null;
}
