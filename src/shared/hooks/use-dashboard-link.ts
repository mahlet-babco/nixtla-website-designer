"use client";

import { usePathname } from "next/navigation";
import { getDashboardLink } from "@/shared/lib/links";

export function useDashboardLink(): string {
  const pathname = usePathname();
  return getDashboardLink(pathname);
}
