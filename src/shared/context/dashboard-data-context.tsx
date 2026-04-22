"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  useUserTeam,
  useApiKeys,
  useUsageStats,
} from "@/shared/hooks/use-dashboard-data";

// ────────────────────────────────────────────
// Types
// ────────────────────────────────────────────

interface Team {
  id: string;
  name: string;
  rate_limit_month?: number;
  rate_limit_minute?: number;
}

interface ApiKey {
  id: string;
  name: string | null;
  value: string;
  status: string;
  created_at: string;
  rate_limit_month: number;
  rate_limit_minute: number;
}

interface UsageStats {
  totalRequests: number;
  maxRequests: number;
  maxRequestsPerMinute: number;
}

interface DailyUsage {
  date: string;
  count: number;
}

type UsagePeriod = "daily" | "weekly" | "monthly" | "yearly";

interface DashboardDataContextValue {
  // Team
  team: Team | null;
  teamLoading: boolean;
  teamError: string | null;
  refetchTeam: () => void;

  // API Keys
  keys: ApiKey[];
  keysLoading: boolean;
  keysError: string | null;
  createKey: (
    name: string,
    rateLimitMonth?: number,
    rateLimitMinute?: number
  ) => Promise<{
    id: string;
    name: string | null;
    value: string;
    status: string;
    rate_limit_month: number;
    rate_limit_minute: number;
  } | null>;
  updateKey: (
    keyId: string,
    updates: {
      name?: string;
      rateLimitMonth?: number;
      rateLimitMinute?: number;
    }
  ) => Promise<void>;
  deleteKey: (keyId: string) => Promise<void>;
  refetchKeys: () => void;

  // Usage Stats
  stats: UsageStats | null;
  dailyUsage: DailyUsage[];
  statsLoading: boolean;
  statsError: string | null;
  period: UsagePeriod;
  setPeriod: (period: UsagePeriod) => void;
  refetchStats: () => void;
}

// ────────────────────────────────────────────
// Context
// ────────────────────────────────────────────

export const DashboardDataContext = createContext<DashboardDataContextValue | null>(
  null
);

// ────────────────────────────────────────────
// Provider
// ────────────────────────────────────────────

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const {
    team,
    loading: teamLoading,
    error: teamError,
    refetch: refetchTeam,
  } = useUserTeam();

  const {
    keys,
    loading: keysLoading,
    error: keysError,
    createKey,
    updateKey,
    deleteKey,
    refetch: refetchKeys,
  } = useApiKeys(team?.id);

  const {
    stats,
    dailyUsage,
    loading: statsLoading,
    error: statsError,
    period,
    setPeriod,
    refetch: refetchStats,
  } = useUsageStats(team?.id);

  return (
    <DashboardDataContext.Provider
      value={{
        team,
        teamLoading,
        teamError,
        refetchTeam,
        keys,
        keysLoading,
        keysError,
        createKey,
        updateKey,
        deleteKey,
        refetchKeys,
        stats,
        dailyUsage,
        statsLoading,
        statsError,
        period,
        setPeriod,
        refetchStats,
      }}
    >
      {children}
    </DashboardDataContext.Provider>
  );
}

// ────────────────────────────────────────────
// Hook
// ────────────────────────────────────────────

export function useDashboardData(): DashboardDataContextValue {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error(
      "useDashboardData must be used within a DashboardDataProvider"
    );
  }
  return ctx;
}
