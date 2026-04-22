"use client";

import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Progress } from "@/shared/components/ui/progress";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useDashboardData } from "@/shared/context/dashboard-data-context";
import { UsageChart } from "@/modules/dashboard";
import { track } from "@/shared/lib/analytics";
import { cn } from "@/shared/lib/utils";

type UsagePeriod = "daily" | "weekly" | "monthly" | "yearly";

const PERIODS: UsagePeriod[] = ["daily", "weekly", "monthly", "yearly"];

const DEMO_DATA: Record<string, Array<{ date: string; count: number }>> = {
  daily: [
    { date: "2026-04-14", count: 45 },
    { date: "2026-04-15", count: 87 },
    { date: "2026-04-16", count: 134 },
    { date: "2026-04-17", count: 56 },
    { date: "2026-04-18", count: 98 },
    { date: "2026-04-19", count: 123 },
    { date: "2026-04-20", count: 31 },
  ],
  weekly: [
    { date: "2026-W09", count: 45 },
    { date: "2026-W10", count: 87 },
    { date: "2026-W11", count: 134 },
    { date: "2026-W12", count: 210 },
    { date: "2026-W13", count: 89 },
    { date: "2026-W14", count: 321 },
    { date: "2026-W15", count: 152 },
    { date: "2026-W16", count: 4 },
  ],
  monthly: [
    { date: "2025-11", count: 234 },
    { date: "2025-12", count: 456 },
    { date: "2026-01", count: 189 },
    { date: "2026-02", count: 367 },
    { date: "2026-03", count: 521 },
    { date: "2026-04", count: 542 },
  ],
  yearly: [
    { date: "2024", count: 892 },
    { date: "2025", count: 2341 },
    { date: "2026", count: 542 },
  ],
};

const DEMO_STATS = { totalRequests: 542, maxRequests: 1000, maxRequestsPerMinute: 200 };

export default function UsagePage() {
  const {
    stats,
    dailyUsage,
    teamLoading,
    statsLoading,
    period,
    setPeriod,
  } = useDashboardData();

  const [demoMode, setDemoMode] = useState(false);

  const loading = teamLoading || statsLoading;

  const activeStats = demoMode ? DEMO_STATS : {
    totalRequests: stats?.totalRequests ?? 0,
    maxRequests: stats?.maxRequests ?? 1000,
    maxRequestsPerMinute: stats?.maxRequestsPerMinute ?? 200,
  };

  const totalRequests = activeStats.totalRequests;
  const maxRequests = activeStats.maxRequests;
  const maxRequestsPerMinute = activeStats.maxRequestsPerMinute;
  const usagePercent =
    maxRequests > 0 ? Math.min((totalRequests / maxRequests) * 100, 100) : 0;

  const chartData = demoMode ? (DEMO_DATA[period] ?? DEMO_DATA.daily) : dailyUsage;
  const chartPeriod: UsagePeriod = period as UsagePeriod;

  return (
    <div
      className="flex flex-col flex-1 min-h-0 overflow-hidden"
      style={{ padding: "15px 30px 30px 30px" }}
    >
      {/* Header row */}
      <div className="flex items-center justify-between shrink-0 mb-[30px]">
        <p className="eyebrow-sm text-ink-muted">USAGE</p>
        <div className="flex items-center gap-3">
          {process.env.NODE_ENV === "development" && (
            <button
              onClick={() => setDemoMode((d) => !d)}
              style={{
                fontFamily: "Supply",
                fontSize: "10px",
                letterSpacing: "0.05em",
                padding: "5px 10px",
                border: "1px solid",
                borderColor: demoMode ? "#222121" : "var(--border)",
                background: demoMode ? "#222121" : "transparent",
                color: demoMode ? "white" : "var(--muted-foreground)",
                cursor: "pointer",
              }}
            >
              DEMO {demoMode ? "ON" : "OFF"}
            </button>
          )}
          <Button
            size="sm"
            data-track-event="cta_click"
            data-track-label="manage_usage"
            data-track-section="usage"
          >
            MANAGE USAGE
          </Button>
        </div>
      </div>

      {/* Two-column: heading left, stat cards right */}
      <div
        className="flex items-start justify-between shrink-0"
        style={{ marginBottom: "32px" }}
      >
        <div>
          <h1
            className="font-dot-gothic leading-none"
            style={{ fontSize: "38px", marginBottom: "24px" }}
          >
            Usage
          </h1>
          <p className="text-sm text-ink-muted">
            Monitor your API and rate usage.
          </p>
        </div>

        <div className="flex shrink-0 ml-8">
          {/* Monthly Usage card */}
          <div
            style={{
              width: "344px",
              height: "105px",
              border: "1px solid #e2dfd9",
              borderRight: "none",
              padding: "15px 15px",
            }}
          >
            <p className="text-sm font-medium" style={{ marginBottom: "12px" }}>
              Monthly Usage:
            </p>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-3 w-28" />
              </div>
            ) : (
              <div className="space-y-[8px]">
                <div style={{ border: "1px solid #e2dfd9" }}>
                  <Progress
                    value={usagePercent}
                    className="rounded-none h-[8px] border-0 [&>[data-slot=progress-indicator]]:bg-[#8A94D4]"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="eyebrow-sm text-ink-muted">
                    {Math.round(usagePercent)}% USED
                  </span>
                  <span className="eyebrow-sm text-ink">
                    {totalRequests.toLocaleString()}/
                    {maxRequests.toLocaleString()} CALLS
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Rate Limit card */}
          <div
            style={{
              width: "222px",
              height: "105px",
              border: "1px solid #e2dfd9",
              padding: "15px 15px 15px 15px",
            }}
          >
            <p className="text-sm font-medium" style={{ marginBottom: "12px" }}>
              Rate Limit
            </p>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <p
                  className="font-dot-gothic leading-none"
                  style={{ fontSize: "20px", marginBottom: "8px" }}
                >
                  {maxRequestsPerMinute.toLocaleString()}
                </p>
                <p className="text-ink-muted" style={{ fontSize: "12px" }}>
                  Requests per minute
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* My Usage — fills remaining space */}
      <div className="flex flex-col flex-1 min-h-0">
        {/* Section header + period selector */}
        <div className="flex items-center justify-between mb-3 shrink-0">
          <span className="text-sm font-medium">My Usage</span>
          <div className="flex items-center">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPeriod(p);
                  track({
                    event: "usage_period_changed",
                    properties: { period: p },
                  });
                }}
                className={cn(
                  "eyebrow-sm px-3 py-1.5 border transition-colors",
                  period === p
                    ? "border-ink text-ink"
                    : "border-transparent text-ink-muted hover:text-ink"
                )}
                data-track-event="usage_period_changed"
                data-track-label={p}
                data-track-section="usage"
              >
                {p.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Black divider */}
        <div className="shrink-0" style={{ height: "1px", backgroundColor: "#222121" }} />

        {/* Chart — fills remaining height */}
        <div className="flex-1 min-h-0" style={{ paddingTop: "30px" }}>
          {loading ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <UsageChart data={chartData} period={chartPeriod} />
          )}
        </div>
      </div>
    </div>
  );
}
