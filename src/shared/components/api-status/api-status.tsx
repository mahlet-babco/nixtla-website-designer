"use client";

import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { useAPIStatus } from "@/shared/hooks/use-api-status";

const STATUS_COLORS: Record<string, string> = {
  none: "bg-api-status-ok",
  minor: "bg-yellow-500",
  major: "bg-orange-500",
} as const;

const LOADING_STATUS = { indicator: "minor", description: "Checking..." };

export default function APIStatusBadge() {
  const status = useAPIStatus();
  const resolvedStatus = status ?? LOADING_STATUS;
  const statusColor = STATUS_COLORS[resolvedStatus.indicator] ?? "bg-red-500";

  return (
    <Button variant="outline" className="h-12">
      <Link
        href="http://status.nixtla.io"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 px-0.5"
      >
        <span className={`h-2 w-2 rounded-full -mt-3 ${statusColor}`} />
        <span className="ml-1 text-left">
          <span className="font-mono block text-[12px] tracking-tight">
            API Status:
          </span>
          <span className="eyebrow-sm">{resolvedStatus.description}</span>
        </span>
      </Link>
    </Button>
  );
}
