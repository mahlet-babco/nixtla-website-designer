"use client";

import {
  Users,
  MousePointerClick,
  Eye,
  ArrowDownUp,
  Clock,
  Layers,
} from "lucide-react";

interface KpiCardsProps {
  aggregate: number[];
}

const KPI_CONFIG = [
  { label: "Visitors", icon: Users, format: "number" },
  { label: "Visits", icon: MousePointerClick, format: "number" },
  { label: "Pageviews", icon: Eye, format: "number" },
  { label: "Bounce Rate", icon: ArrowDownUp, format: "percent" },
  { label: "Avg Duration", icon: Clock, format: "duration" },
  { label: "Views / Visit", icon: Layers, format: "decimal" },
] as const;

function formatValue(value: number, format: string): string {
  switch (format) {
    case "number":
      return value.toLocaleString();
    case "percent":
      return `${Math.round(value)}%`;
    case "duration": {
      const minutes = Math.floor(value / 60);
      const seconds = Math.round(value % 60);
      return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
    }
    case "decimal":
      return value.toFixed(1);
    default:
      return String(value);
  }
}

export function KpiCards({ aggregate }: KpiCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {KPI_CONFIG.map((kpi, i) => (
        <div key={kpi.label} className="flex flex-col gap-1 analytics-card">
          <div className="flex items-center gap-2 text-ink-muted">
            <kpi.icon className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">{kpi.label}</span>
          </div>
          <span className="heading-card">
            {aggregate[i] != null ? formatValue(aggregate[i], kpi.format) : "—"}
          </span>
        </div>
      ))}
    </div>
  );
}
