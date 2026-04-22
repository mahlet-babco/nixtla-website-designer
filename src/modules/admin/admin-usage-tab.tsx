"use client";

import { useState, useEffect, useCallback } from "react";
import { Activity, Gauge } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { UsageProgressBar } from "@/modules/dashboard/usage-progress-bar";
import { UsageChart } from "@/modules/dashboard/usage-chart";
import type { UserRow } from "./users-table";
import { getAccessToken } from "@/shared/lib/admin-utils";

type UsagePeriod = "hourly" | "daily" | "weekly" | "monthly" | "yearly";

interface UsageData {
  stats: {
    totalRequests: number;
    maxRequests: number;
    maxRequestsPerMinute: number;
  };
  dailyUsage: Array<{ date: string; count: number }>;
}

interface AdminUsageTabProps {
  user: UserRow;
}

export function AdminUsageTab({ user }: AdminUsageTabProps) {
  const [data, setData] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<UsagePeriod>("monthly");

  const fetchUsage = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(
        `/api/admin/users/${user.id}/usage?period=${period}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("Failed to fetch usage");
      const json: UsageData = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch usage:", err);
    } finally {
      setLoading(false);
    }
  }, [user.id, period]);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Usage</h3>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="card-header-row">
            <CardTitle className="text-sm font-medium">Monthly Usage</CardTitle>
            <Activity className="size-4 text-ink-muted" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-3 w-16 ml-auto" />
              </div>
            ) : (
              <UsageProgressBar
                current={data?.stats.totalRequests ?? 0}
                max={data?.stats.maxRequests ?? 0}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="card-header-row">
            <CardTitle className="text-sm font-medium">Rate Limit</CardTitle>
            <Gauge className="size-4 text-ink-muted" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div>
                <p className="text-2xl font-bold">
                  {data?.stats.maxRequestsPerMinute ?? 0}
                </p>
                <p>requests per minute</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-base">API Calls</CardTitle>
            <Tabs
              value={period}
              onValueChange={(v: string) => setPeriod(v as UsagePeriod)}
            >
              <TabsList className="flex-wrap h-auto gap-0.5 p-0.5">
                <TabsTrigger value="hourly" className="responsive-badge">
                  Hourly
                </TabsTrigger>
                <TabsTrigger value="daily" className="responsive-badge">
                  Daily
                </TabsTrigger>
                <TabsTrigger value="weekly" className="responsive-badge">
                  Weekly
                </TabsTrigger>
                <TabsTrigger value="monthly" className="responsive-badge">
                  Monthly
                </TabsTrigger>
                <TabsTrigger value="yearly" className="responsive-badge">
                  Yearly
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[250px] w-full" />
          ) : (
            <UsageChart data={data?.dailyUsage ?? []} period={period} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
