"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import { supabase } from "@/shared/lib/supabase/client";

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

interface TeamMember {
  user_id: string;
  email: string;
  role: string;
}

interface UserProfile {
  id: string;
  email: string;
  name?: string;
  details?: {
    company?: string;
    job_position?: string;
    intended_use?: string;
  } | null;
}

// ────────────────────────────────────────────
// Helper: get Supabase access token
// ────────────────────────────────────────────

async function getAccessToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

// ────────────────────────────────────────────
// useUserTeam
// ────────────────────────────────────────────

export function useUserTeam() {
  const { user } = useAuth();
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // silent=true skips loading/error state (used by realtime callbacks)
  const fetchTeam = useCallback(async (silent = false) => {
    if (!user?.email) {
      if (!silent) setLoading(false);
      return;
    }

    if (!silent) { setLoading(true); setError(null); }

    try {
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("id")
        .eq("email", user.email)
        .single();

      if (userError || !userData) throw new Error("User not found");

      const { data: teamLink, error: teamLinkError } = await supabase
        .from("users_teams")
        .select("team")
        .eq("user", userData.id)
        .limit(1)
        .single();

      if (teamLinkError || !teamLink) throw new Error("No team found for user");

      const { data: teamData, error: teamError } = await supabase
        .from("teams")
        .select("id, name, rate_limit_month, rate_limit_minute")
        .eq("id", teamLink.team)
        .single();

      if (teamError || !teamData) throw new Error("Team not found");

      // Auto-clamp: if per-minute limit exceeds per-month limit, fix it via API
      if (
        teamData.rate_limit_minute != null &&
        teamData.rate_limit_month != null &&
        teamData.rate_limit_minute > teamData.rate_limit_month
      ) {
        const clamped = teamData.rate_limit_month;
        // Update local state immediately
        setTeam({ ...teamData, rate_limit_minute: clamped });
        // Persist via server endpoint (service client bypasses RLS)
        const token = await getAccessToken();
        if (token) {
          fetch("/api/team/clamp-limits", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {/* best-effort */});
        }
      } else {
        setTeam(teamData);
      }
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Failed to fetch team");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  // Realtime: re-fetch when team row is updated
  useEffect(() => {
    if (!team?.id) return;

    const channel = supabase
      .channel(`teams:${team.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "teams", filter: `id=eq.${team.id}` },
        () => fetchTeam(true)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [team?.id, fetchTeam]);

  return { team, loading, error, refetch: () => fetchTeam(false) };
}

// ────────────────────────────────────────────
// useApiKeys
// ────────────────────────────────────────────

export function useApiKeys(teamId: string | undefined) {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchKeys = useCallback(async (silent = false) => {
    if (!teamId) {
      if (!silent) setLoading(false);
      return;
    }

    if (!silent) { setLoading(true); setError(null); }

    try {
      const { data, error: queryError } = await supabase
        .from("keys")
        .select("id, name, value, status, created_at, rate_limit_month, rate_limit_minute")
        .eq("team", teamId)
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (queryError) throw queryError;

      setKeys(data ?? []);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Failed to fetch API keys");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  // Realtime: any INSERT/UPDATE/DELETE on this team's keys
  useEffect(() => {
    if (!teamId) return;

    const channel = supabase
      .channel(`keys:team:${teamId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "keys", filter: `team=eq.${teamId}` },
        () => fetchKeys(true)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [teamId, fetchKeys]);

  const createKey = useCallback(async (
    name: string,
    rateLimitMonth?: number,
    rateLimitMinute?: number
  ): Promise<{
    id: string;
    name: string | null;
    value: string;
    status: string;
    rate_limit_month: number;
    rate_limit_minute: number;
  } | null> => {
    if (!teamId) return null;

    const token = await getAccessToken();
    if (!token) throw new Error("Not authenticated");

    const response = await fetch("/api/keys", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        teamId,
        name,
        ...(rateLimitMonth !== undefined && { rateLimitMonth }),
        ...(rateLimitMinute !== undefined && { rateLimitMinute }),
      }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to create key");
    }

    const newKey = await response.json();
    await fetchKeys(true); // realtime will also fire, but be explicit
    return newKey;
  }, [teamId, fetchKeys]);

  const updateKey = useCallback(
    async (keyId: string, updates: {
      name?: string;
      rateLimitMonth?: number;
      rateLimitMinute?: number;
    }): Promise<void> => {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const response = await fetch(`/api/keys/${keyId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update key");
      }

      await fetchKeys(true);
    },
    [fetchKeys]
  );

  const deleteKey = useCallback(
    async (keyId: string): Promise<void> => {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const response = await fetch(`/api/keys/${keyId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete key");
      }

      await fetchKeys(true); // realtime will also fire, but be explicit
    },
    [fetchKeys]
  );

  return { keys, loading, error, createKey, updateKey, deleteKey, refetch: () => fetchKeys(false) };
}

// ────────────────────────────────────────────
// useUsageStats
// ────────────────────────────────────────────

export function useUsageStats(teamId: string | undefined) {
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [dailyUsage, setDailyUsage] = useState<DailyUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<UsagePeriod>("monthly");
  // Stable string of sorted key IDs — drives the realtime subscription
  const [keyIdsStr, setKeyIdsStr] = useState<string>("");

  const fetchStats = useCallback(async (silent = false) => {
    if (!teamId) {
      if (!silent) setLoading(false);
      return;
    }

    if (!silent) { setLoading(true); setError(null); }

    try {
      const { data: teamData, error: teamError } = await supabase
        .from("teams")
        .select("rate_limit_month, rate_limit_minute")
        .eq("id", teamId)
        .single();

      if (teamError) throw teamError;

      const { data: teamKeys, error: keysError } = await supabase
        .from("keys")
        .select("id")
        .eq("team", teamId);

      if (keysError) throw keysError;

      const keyIds = (teamKeys ?? []).map((k) => k.id).sort();
      // Update stable key IDs string for the realtime subscription effect
      const newKeyIdsStr = keyIds.join(",");
      setKeyIdsStr((prev) => (prev === newKeyIdsStr ? prev : newKeyIdsStr));

      const now = new Date();

      let chartStartDate: Date;
      switch (period) {
        case "daily":
          chartStartDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case "weekly":
          chartStartDate = new Date(now);
          chartStartDate.setDate(now.getDate() - 7);
          break;
        case "yearly":
          chartStartDate = new Date(now.getFullYear(), 0, 1);
          break;
        case "monthly":
        default:
          chartStartDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
      }

      const monthlyStartDate = new Date(now.getFullYear(), now.getMonth(), 1);

      let totalRequests = 0;
      const usageByDate: Record<string, number> = {};

      if (keyIds.length > 0) {
        const { count: monthlyCount, error: monthlyCountError } = await supabase
          .from("requests")
          .select("id", { count: "exact", head: true })
          .in("key", keyIds)
          .gte("created_at", monthlyStartDate.toISOString());

        if (monthlyCountError) throw monthlyCountError;
        totalRequests = monthlyCount ?? 0;

        let offset = 0;
        const pageSize = 1000;
        let hasMore = true;

        while (hasMore) {
          const { data: requests, error: reqError } = await supabase
            .from("requests")
            .select("created_at")
            .in("key", keyIds)
            .gte("created_at", chartStartDate.toISOString())
            .range(offset, offset + pageSize - 1);

          if (reqError) throw reqError;

          for (const req of requests ?? []) {
            const date = req.created_at.split("T")[0];
            usageByDate[date] = (usageByDate[date] ?? 0) + 1;
          }

          hasMore = (requests?.length ?? 0) === pageSize;
          offset += pageSize;
        }
      }

      setStats({
        totalRequests,
        maxRequests: teamData?.rate_limit_month ?? 0,
        maxRequestsPerMinute: teamData?.rate_limit_minute ?? 0,
      });

      setDailyUsage(
        Object.entries(usageByDate)
          .map(([date, count]) => ({ date, count }))
          .sort((a, b) => a.date.localeCompare(b.date))
      );
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Failed to fetch usage stats");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [teamId, period]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Realtime: subscribe to ALL inserts on the requests table (no per-key filter,
  // which can be unreliable with many key IDs or unconfigured Realtime filters).
  // fetchStats already filters by team keys, so extra events are harmless.
  useEffect(() => {
    if (!teamId) return;

    const channel = supabase
      .channel(`requests:team:${teamId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "requests",
        },
        () => fetchStats(true)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [teamId, fetchStats]);

  return { stats, dailyUsage, loading, error, period, setPeriod, refetch: () => fetchStats(false) };
}

// ────────────────────────────────────────────
// useTeamMembers
// ────────────────────────────────────────────

export function useTeamMembers(teamId: string | undefined) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async (silent = false) => {
    if (!teamId) {
      if (!silent) setLoading(false);
      return;
    }

    if (!silent) { setLoading(true); setError(null); }

    try {
      const { data, error: queryError } = await supabase
        .from("users_teams")
        .select("user, role, users(email)")
        .eq("team", teamId);

      if (queryError) throw queryError;

      const mapped: TeamMember[] = (data ?? []).map((row: Record<string, unknown>) => ({
        user_id: row.user as string,
        email: (row.users as Record<string, string>)?.email ?? "",
        role: (row.role as string) ?? "member",
      }));

      setMembers(mapped);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Failed to fetch team members");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  // Realtime: any change to team membership
  useEffect(() => {
    if (!teamId) return;

    const channel = supabase
      .channel(`users_teams:${teamId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "users_teams", filter: `team=eq.${teamId}` },
        () => fetchMembers(true)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [teamId, fetchMembers]);

  return { members, loading, error, refetch: () => fetchMembers(false) };
}

// ────────────────────────────────────────────
// useUserProfile
// ────────────────────────────────────────────

export function useUserProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async (silent = false) => {
    if (!user?.email) {
      if (!silent) setLoading(false);
      return;
    }

    if (!silent) { setLoading(true); setError(null); }

    try {
      const { data, error: queryError } = await supabase
        .from("users")
        .select("id, email, name, details")
        .eq("email", user.email)
        .single();

      if (queryError) throw queryError;

      setProfile(data);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Failed to fetch profile");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Realtime: re-fetch when user row is updated
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel(`users:${profile.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "users", filter: `id=eq.${profile.id}` },
        () => fetchProfile(true)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [profile?.id, fetchProfile]);

  const updateProfile = useCallback(
    async (updates: Partial<Pick<UserProfile, "name" | "details">>) => {
      if (!profile?.id) throw new Error("No profile loaded");

      const { data, error: updateError } = await supabase
        .from("users")
        .update(updates)
        .eq("id", profile.id)
        .select("id, email, name, details")
        .single();

      if (updateError) throw updateError;

      setProfile(data);
      return data;
    },
    [profile?.id]
  );

  return { profile, loading, error, updateProfile, refetch: () => fetchProfile(false) };
}
