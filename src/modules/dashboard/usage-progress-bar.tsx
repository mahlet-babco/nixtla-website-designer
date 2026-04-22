"use client";

import { Info } from "lucide-react";
import { Progress } from "@/shared/components/ui/progress";

interface UsageProgressBarProps {
  current: number;
  max: number;
}

export function UsageProgressBar({ current, max }: UsageProgressBarProps) {
  const percentage = max > 0 ? Math.min((current / max) * 100, 100) : 0;

  return (
    <div className="space-y-[6px]">
      <div className="flex items-center justify-between">
        <span className="eyebrow-sm text-ink-muted">API Calls This Month</span>
        <Info className="h-3 w-3 text-ink-muted shrink-0" />
      </div>
      <Progress
        value={percentage}
        className="rounded-none border border-border h-2"
      />
      <div className="flex items-center justify-between">
        <span className="eyebrow-sm text-ink-muted">{Math.round(percentage)}%</span>
        <span className="eyebrow-sm text-ink">
          {current.toLocaleString()}/{max.toLocaleString()} Calls
        </span>
      </div>
    </div>
  );
}
