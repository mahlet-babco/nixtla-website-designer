"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import {
  CallsBookedChart,
  CountriesList,
  DevicesChart,
  EventsTable,
  KpiCards,
  PERIOD_OPTIONS,
  SegmentsCard,
  TopPagesChart,
  TopSourcesChart,
  VisitorsChart,
  type AnalyticsData,
  type Period,
} from "@/modules/admin/analytics";
import { cn } from "@/shared/lib/utils";
import { Loader2 } from "lucide-react";

export default function AdminAnalyticsPage() {
  const { session } = useAuth();
  const [period, setPeriod] = useState<Period>("30d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(
    async (p: Period) => {
      if (!session?.access_token) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admin/analytics?period=${p}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!res.ok) {
          let message = `HTTP ${res.status}`;
          try {
            const errJson = await res.json();
            message = errJson?.error || message;
          } catch {
            // ignore JSON parse errors on error responses
          }
          throw new Error(message);
        }
        const json = await res.json();
        setData(json);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load analytics");
      } finally {
        setLoading(false);
      }
    },
    [session?.access_token]
  );

  useEffect(() => {
    fetchData(period);
  }, [period, fetchData]);

  function handlePeriodChange(p: Period) {
    setPeriod(p);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="heading-card">Analytics</h2>
          <p className="text-sm text-ink-muted">
            Site traffic and engagement from Plausible
          </p>
        </div>

        {/* Period selector */}
        <div className="flex rounded-lg border bg-surface/50 p-0.5">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => handlePeriodChange(opt.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                period === opt.value
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Loading overlay */}
      {loading && !data && (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
        </div>
      )}

      {/* Dashboard content */}
      {data && (
        <div
          className={cn(
            "space-y-6",
            loading && "opacity-60 pointer-events-none"
          )}
        >
          {/* KPI Cards */}
          <KpiCards aggregate={data.aggregate} />

          {/* Visitors by section */}
          <SegmentsCard segments={data.segments} />

          {/* Visitors over time */}
          <VisitorsChart data={data.timeseries} period={period} />

          {/* Calls booked */}
          <CallsBookedChart
            total={data.callsBooked.total}
            data={data.callsBooked.timeseries}
            period={period}
          />

          {/* Top Pages + Top Sources */}
          <div className="grid gap-6 lg:grid-cols-2">
            <TopPagesChart data={data.pages} />
            <TopSourcesChart data={data.sources} />
          </div>

          {/* Countries + Devices/Browsers */}
          <div className="grid gap-6 lg:grid-cols-2">
            <CountriesList data={data.countries} />
            <DevicesChart devices={data.devices} browsers={data.browsers} />
          </div>

          {/* Custom Events */}
          <EventsTable data={data.events} />
        </div>
      )}
    </div>
  );
}
