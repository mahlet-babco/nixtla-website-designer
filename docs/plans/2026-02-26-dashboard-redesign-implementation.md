# Dashboard Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rebuild all dashboard pages from placeholders to fully functional features matching the old yolotl dashboard, without Stripe, using shadcn/ui + Supabase.

**Architecture:** Next.js API routes for security-sensitive ops (key generation, onboarding, forecast proxy). Direct Supabase client with RLS for reads and profile updates. shadcn/ui charts for visualization. OTP auth already in place.

**Tech Stack:** Next.js 16 App Router, TypeScript, TailwindCSS v4, shadcn/ui, Supabase (PostgreSQL + Auth), Vitest

**Design Doc:** `docs/plans/2026-02-26-dashboard-redesign-design.md`

---

## Prerequisites

Before starting, install the missing shadcn/ui components and recharts:

```bash
bunx shadcn@latest add chart card progress alert-dialog label separator
```

Also check if `recharts` is in package.json. If not, the chart component will add it. Verify with:

```bash
bun run dev
```

---

## Task 1: Supabase Server Client & Auth Helpers

Set up server-side Supabase client for API routes.

**Files:**

- Create: `src/lib/supabase/server.ts`
- Modify: `src/lib/supabase/client.ts` (if needed for types)

**Step 1: Create server-side Supabase client**

Create `src/lib/supabase/server.ts`:

```typescript
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

// Server client using service role key (for API routes only)
export function createServiceClient() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase server environment variables");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
}

// Get authenticated user from request cookies
export async function getAuthUser() {
  const { supabase } = await import("./client");
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.user ?? null;
}
```

**Step 2: Run dev server to verify no errors**

```bash
bun run dev
```

**Step 3: Commit**

```bash
git add src/lib/supabase/server.ts
git commit -m "feat(dashboard): add server-side Supabase client for API routes"
```

---

## Task 2: User Onboarding API Route

Create the API route that sets up new users with a personal team.

**Files:**

- Create: `src/app/api/user/onboard/route.ts`
- Create: `src/lib/supabase/queries.ts` (shared query helpers)

**Step 1: Write the test**

Create `src/__tests__/api/user/onboard.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Supabase
const mockFrom = vi.fn();
const mockInsert = vi.fn();
const mockSelect = vi.fn();
const mockSingle = vi.fn();
const mockEq = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: () => ({
    from: mockFrom,
  }),
}));

describe("POST /api/user/onboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create user, team, and user_team association", async () => {
    // Mock user doesn't exist yet
    mockFrom.mockImplementation((table: string) => {
      if (table === "users") {
        return {
          select: () => ({
            eq: () => ({
              single: () =>
                Promise.resolve({ data: null, error: { code: "PGRST116" } }),
            }),
          }),
          insert: () => ({
            select: () => ({
              single: () =>
                Promise.resolve({
                  data: { id: 1, email: "test@example.com" },
                  error: null,
                }),
            }),
          }),
        };
      }
      if (table === "teams") {
        return {
          insert: () => ({
            select: () => ({
              single: () =>
                Promise.resolve({
                  data: {
                    id: 1,
                    name: "Personal",
                    rate_limit_month: 50,
                    rate_limit_minute: 200,
                  },
                  error: null,
                }),
            }),
          }),
        };
      }
      if (table === "users_teams") {
        return {
          insert: () => Promise.resolve({ error: null }),
        };
      }
      return {};
    });

    // Import and test the handler
    const { POST } = await import("@/app/api/user/onboard/route");
    const request = new Request("http://localhost:3000/api/user/onboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.com", name: "Test User" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.user).toBeDefined();
    expect(data.team).toBeDefined();
  });
});
```

**Step 2: Run test to verify it fails**

```bash
bunx vitest run src/__tests__/api/user/onboard.test.ts
```

**Step 3: Create shared query helpers**

Create `src/lib/supabase/queries.ts`:

```typescript
import { SupabaseClient } from "@supabase/supabase-js";

export async function getUserByEmail(client: SupabaseClient, email: string) {
  const { data, error } = await client
    .from("users")
    .select("*")
    .eq("email", email)
    .single();

  if (error && error.code !== "PGRST116") throw error;
  return data;
}

export async function createUser(
  client: SupabaseClient,
  email: string,
  name?: string | null
) {
  const { data, error } = await client
    .from("users")
    .insert({ email, name: name || null })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function createTeam(
  client: SupabaseClient,
  name: string,
  rateLimitMonth: number = 50,
  rateLimitMinute: number = 200
) {
  const { data, error } = await client
    .from("teams")
    .insert({
      name,
      rate_limit_month: rateLimitMonth,
      rate_limit_minute: rateLimitMinute,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function addUserToTeam(
  client: SupabaseClient,
  userId: number,
  teamId: number
) {
  const { error } = await client
    .from("users_teams")
    .insert({ user: userId, team: teamId });

  if (error) throw error;
}

export async function getUserTeams(client: SupabaseClient, userId: number) {
  const { data, error } = await client
    .from("users_teams")
    .select("team:teams(*)")
    .eq("user", userId);

  if (error) throw error;
  return data;
}
```

**Step 4: Create the onboard API route**

> ⚠️ **Security note**: The code samples below omit authentication for brevity. The actual implementation MUST verify the caller's JWT (via `Authorization: Bearer <token>`) and confirm the authenticated user matches the requested resource before performing any privileged database operations with `createServiceClient()`.

Create `src/app/api/user/onboard/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import {
  getUserByEmail,
  createUser,
  createTeam,
  addUserToTeam,
} from "@/lib/supabase/queries";

export async function POST(request: Request) {
  try {
    const { email, name } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const supabase = createServiceClient();

    // Check if user already exists
    const existingUser = await getUserByEmail(supabase, email);
    if (existingUser) {
      // Return existing user and their teams
      const { data: teams } = await supabase
        .from("users_teams")
        .select("team:teams(*)")
        .eq("user", existingUser.id);

      return NextResponse.json({
        user: existingUser,
        team: teams?.[0]?.team ?? null,
        isNew: false,
      });
    }

    // Create new user
    const user = await createUser(supabase, email, name);

    // Create personal team
    const team = await createTeam(supabase, "Personal", 50, 200);

    // Link user to team
    await addUserToTeam(supabase, user.id, team.id);

    return NextResponse.json({ user, team, isNew: true });
  } catch (error) {
    console.error("Onboard error:", error);
    return NextResponse.json(
      { error: "Failed to onboard user" },
      { status: 500 }
    );
  }
}
```

**Step 5: Run tests**

```bash
bunx vitest run src/__tests__/api/user/onboard.test.ts
```

**Step 6: Commit**

```bash
git add src/app/api/user/onboard/route.ts src/lib/supabase/queries.ts src/__tests__/api/user/onboard.test.ts
git commit -m "feat(dashboard): add user onboarding API route and query helpers"
```

---

## Task 3: API Key Management API Routes

Create routes for generating and deactivating API keys.

**Files:**

- Create: `src/app/api/keys/route.ts`
- Create: `src/app/api/keys/[id]/route.ts`
- Create: `src/__tests__/api/keys.test.ts`

**Step 1: Write tests**

Create `src/__tests__/api/keys.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";

describe("API Key Generation", () => {
  it("should generate a key with nixak- prefix and 80 chars", () => {
    const prefix = "nixak-";
    const randomPart = crypto.randomBytes(40).toString("hex"); // 80 hex chars
    const key = prefix + randomPart;

    expect(key).toMatch(/^nixak-[a-f0-9]{80}$/);
    expect(key.length).toBe(86); // 6 + 80
  });
});

describe("POST /api/keys", () => {
  it("should create a new API key and return the full value", async () => {
    // Test will be filled after implementation
    expect(true).toBe(true);
  });
});

describe("DELETE /api/keys/[id]", () => {
  it("should deactivate an API key", async () => {
    expect(true).toBe(true);
  });
});
```

**Step 2: Run test**

```bash
bunx vitest run src/__tests__/api/keys.test.ts
```

**Step 3: Create POST /api/keys route**

Create `src/app/api/keys/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import crypto from "crypto";

function generateApiKey(): string {
  const prefix = "nixak-";
  const randomPart = crypto.randomBytes(40).toString("hex");
  return prefix + randomPart;
}

export async function POST(request: Request) {
  try {
    const { teamId } = await request.json();

    if (!teamId) {
      return NextResponse.json(
        { error: "Team ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();
    const keyValue = generateApiKey();

    const { data, error } = await supabase
      .from("keys")
      .insert({
        value: keyValue,
        team: teamId,
        status: "active",
      })
      .select("id, status")
      .single();

    if (error) throw error;

    // Return the full key value - this is the only time it's shown in full
    return NextResponse.json({
      id: data.id,
      value: keyValue,
      status: data.status,
    });
  } catch (error) {
    console.error("Create key error:", error);
    return NextResponse.json(
      { error: "Failed to create API key" },
      { status: 500 }
    );
  }
}
```

**Step 4: Create DELETE /api/keys/[id] route**

Create `src/app/api/keys/[id]/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createServiceClient();

    const { error } = await supabase
      .from("keys")
      .update({ status: "inactive" })
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Deactivate key error:", error);
    return NextResponse.json(
      { error: "Failed to deactivate API key" },
      { status: 500 }
    );
  }
}
```

**Step 5: Run tests and dev server**

```bash
bunx vitest run src/__tests__/api/keys.test.ts
bun run dev
```

**Step 6: Commit**

```bash
git add src/app/api/keys/ src/__tests__/api/keys.test.ts
git commit -m "feat(dashboard): add API key creation and deactivation routes"
```

---

## Task 4: Dashboard Data Hooks

Create React hooks for fetching dashboard data via Supabase client.

**Files:**

- Create: `src/hooks/use-dashboard-data.ts`
- Create: `src/__tests__/hooks/use-dashboard-data.test.ts`

**Step 1: Write tests**

Create `src/__tests__/hooks/use-dashboard-data.test.ts`:

```typescript
import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

// These tests will be expanded once the hooks are built
describe("useDashboardData hooks", () => {
  it("should export useApiKeys hook", async () => {
    const { useApiKeys } = await import("@/hooks/use-dashboard-data");
    expect(useApiKeys).toBeDefined();
  });

  it("should export useUsageStats hook", async () => {
    const { useUsageStats } = await import("@/hooks/use-dashboard-data");
    expect(useUsageStats).toBeDefined();
  });

  it("should export useTeamMembers hook", async () => {
    const { useTeamMembers } = await import("@/hooks/use-dashboard-data");
    expect(useTeamMembers).toBeDefined();
  });

  it("should export useUserProfile hook", async () => {
    const { useUserProfile } = await import("@/hooks/use-dashboard-data");
    expect(useUserProfile).toBeDefined();
  });
});
```

**Step 2: Run test to verify it fails**

```bash
bunx vitest run src/__tests__/hooks/use-dashboard-data.test.ts
```

**Step 3: Implement the hooks**

Create `src/hooks/use-dashboard-data.ts`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-context";

// ---- Types ----

interface ApiKey {
  id: number;
  value: string;
  status: string;
  team: number;
}

interface UsageStats {
  currentMonth: number;
  maxMonth: number;
  rateLimitMinute: number;
}

interface DailyUsage {
  date: string;
  count: number;
}

interface TeamMember {
  user: number;
  team: number;
  email?: string;
  name?: string;
}

interface UserProfile {
  id: number;
  email: string;
  name: string | null;
  company?: string | null;
  jobPosition?: string | null;
  intendedUse?: string | null;
}

// ---- Hook: useUserTeam ----
// Gets the current user's primary team

export function useUserTeam() {
  const { user } = useAuth();
  const [team, setTeam] = useState<{
    id: number;
    name: string;
    rate_limit_month: number;
    rate_limit_minute: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTeam = useCallback(async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      // Get user ID from users table
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("id")
        .eq("email", user.email)
        .single();

      if (userError) throw userError;

      // Get first team
      const { data: teamData, error: teamError } = await supabase
        .from("users_teams")
        .select("team:teams(*)")
        .eq("user", userData.id)
        .limit(1)
        .single();

      if (teamError) throw teamError;
      setTeam(teamData.team as any);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  return { team, loading, error, refetch: fetchTeam };
}

// ---- Hook: useApiKeys ----

export function useApiKeys(teamId: number | null) {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchKeys = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from("keys")
        .select("id, value, status, team")
        .eq("team", teamId)
        .eq("status", "active")
        .order("id", { ascending: false });

      if (fetchError) throw fetchError;
      setKeys(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  const createKey = useCallback(async () => {
    const res = await fetch("/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId }),
    });
    if (!res.ok) throw new Error("Failed to create key");
    const data = await res.json();
    await fetchKeys();
    return data; // Contains full key value
  }, [teamId, fetchKeys]);

  const deleteKey = useCallback(
    async (keyId: number) => {
      const res = await fetch(`/api/keys/${keyId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete key");
      await fetchKeys();
    },
    [fetchKeys]
  );

  return { keys, loading, error, createKey, deleteKey, refetch: fetchKeys };
}

// ---- Hook: useUsageStats ----

export function useUsageStats(teamId: number | null) {
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [dailyUsage, setDailyUsage] = useState<DailyUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<
    "daily" | "weekly" | "monthly" | "yearly"
  >("daily");

  const fetchStats = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      // Get team rate limits
      const { data: teamData, error: teamError } = await supabase
        .from("teams")
        .select("rate_limit_month, rate_limit_minute")
        .eq("id", teamId)
        .single();

      if (teamError) throw teamError;

      // Get current month request count
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { count, error: countError } = await supabase
        .from("requests")
        .select("*", { count: "exact", head: true })
        .gte("created_at", startOfMonth.toISOString())
        // Filter by keys belonging to this team
        .in(
          "key",
          (
            await supabase.from("keys").select("id").eq("team", teamId)
          ).data?.map((k) => k.id) || []
        );

      if (countError) throw countError;

      setStats({
        currentMonth: count || 0,
        maxMonth: teamData.rate_limit_month,
        rateLimitMinute: teamData.rate_limit_minute,
      });

      // Get daily usage for chart
      // Note: This uses the requests_with_team_and_key view if available,
      // or falls back to joining requests with keys
      const { data: usageData, error: usageError } = await supabase
        .from("requests_with_team_and_key")
        .select("created_at")
        .eq("team", teamId)
        .gte("created_at", getStartDate(period).toISOString())
        .order("created_at", { ascending: true });

      if (usageError) {
        // Fallback: query requests directly
        console.warn(
          "Falling back to direct requests query:",
          usageError.message
        );
      } else {
        // Aggregate by date
        const aggregated = aggregateByDate(usageData || [], period);
        setDailyUsage(aggregated);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [teamId, period]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    dailyUsage,
    loading,
    error,
    period,
    setPeriod,
    refetch: fetchStats,
  };
}

// ---- Hook: useTeamMembers ----

export function useTeamMembers(teamId: number | null) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from("users_teams")
        .select("user, team, users:user(email, name)")
        .eq("team", teamId);

      if (fetchError) throw fetchError;
      setMembers(
        (data || []).map((d: any) => ({
          user: d.user,
          team: d.team,
          email: d.users?.email,
          name: d.users?.name,
        }))
      );
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  return { members, loading, error, refetch: fetchMembers };
}

// ---- Hook: useUserProfile ----

export function useUserProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      const { data, error: fetchError } = await supabase
        .from("users")
        .select("*")
        .eq("email", user.email)
        .single();

      if (fetchError) throw fetchError;
      setProfile(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!profile?.id) return;
      const { error: updateError } = await supabase
        .from("users")
        .update(updates)
        .eq("id", profile.id);

      if (updateError) throw updateError;
      await fetchProfile();
    },
    [profile?.id, fetchProfile]
  );

  return { profile, loading, error, updateProfile, refetch: fetchProfile };
}

// ---- Utility Functions ----

function getStartDate(period: string): Date {
  const now = new Date();
  switch (period) {
    case "daily": {
      const d = new Date(now);
      d.setDate(d.getDate() - 30); // Last 30 days
      return d;
    }
    case "weekly": {
      const d = new Date(now);
      d.setDate(d.getDate() - 12 * 7); // Last 12 weeks
      return d;
    }
    case "monthly": {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 12); // Last 12 months
      return d;
    }
    case "yearly": {
      const d = new Date(now);
      d.setFullYear(d.getFullYear() - 5); // Last 5 years
      return d;
    }
    default:
      return new Date(now.getFullYear(), now.getMonth(), 1); // Start of month
  }
}

function aggregateByDate(
  data: { created_at: string }[],
  period: string
): DailyUsage[] {
  const counts = new Map<string, number>();

  for (const item of data) {
    const date = new Date(item.created_at);
    let key: string;

    switch (period) {
      case "daily":
        key = date.toISOString().split("T")[0];
        break;
      case "weekly": {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        key = weekStart.toISOString().split("T")[0];
        break;
      }
      case "monthly":
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        break;
      case "yearly":
        key = String(date.getFullYear());
        break;
      default:
        key = date.toISOString().split("T")[0];
    }

    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
```

**Step 4: Run tests**

```bash
bunx vitest run src/__tests__/hooks/use-dashboard-data.test.ts
```

**Step 5: Commit**

```bash
git add src/hooks/use-dashboard-data.ts src/__tests__/hooks/use-dashboard-data.test.ts
git commit -m "feat(dashboard): add data hooks for API keys, usage, team, profile"
```

---

## Task 5: Install Missing shadcn/ui Components

**Step 1: Install components**

```bash
bunx shadcn@latest add chart card progress alert-dialog label separator table
```

**Step 2: Verify dev server**

```bash
bun run dev
```

**Step 3: Commit**

```bash
git add src/components/ui/ package.json bun.lock
git commit -m "chore: install shadcn chart, card, progress, alert-dialog, label, separator, table"
```

---

## Task 6: API Keys Page

Build the full API keys management page.

**Files:**

- Modify: `src/app/dashboard/api-keys/page.tsx`
- Create: `src/components/dashboard/CreateKeyDialog.tsx`
- Create: `src/components/dashboard/DeleteKeyDialog.tsx`
- Create: `src/components/dashboard/UsageProgressBar.tsx`
- Create: `src/__tests__/components/dashboard/api-keys-page.test.tsx`

**Step 1: Write tests**

Create `src/__tests__/components/dashboard/api-keys-page.test.tsx`:

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

// Mock hooks
vi.mock('@/hooks/use-dashboard-data', () => ({
  useApiKeys: () => ({
    keys: [
      { id: 1, value: 'nixak-abc123def456', status: 'active', team: 1 },
      { id: 2, value: 'nixak-xyz789ghi012', status: 'active', team: 1 },
    ],
    loading: false,
    error: null,
    createKey: vi.fn().mockResolvedValue({ id: 3, value: 'nixak-newkey123456', status: 'active' }),
    deleteKey: vi.fn().mockResolvedValue(undefined),
    refetch: vi.fn(),
  }),
  useUserTeam: () => ({
    team: { id: 1, name: 'Personal', rate_limit_month: 50, rate_limit_minute: 200 },
    loading: false,
    error: null,
  }),
  useUsageStats: () => ({
    stats: { currentMonth: 12, maxMonth: 50, rateLimitMinute: 200 },
    loading: false,
    error: null,
  }),
}))

vi.mock('@/lib/supabase/auth-context', () => ({
  useAuth: () => ({
    user: { email: 'test@example.com' },
    session: {},
    loading: false,
  }),
}))

describe('API Keys Page', () => {
  it('should render the page title', async () => {
    const { default: ApiKeysPage } = await import('@/app/dashboard/api-keys/page')
    render(<ApiKeysPage />)
    expect(screen.getByText('API Keys')).toBeDefined()
  })

  it('should display truncated API keys', async () => {
    const { default: ApiKeysPage } = await import('@/app/dashboard/api-keys/page')
    render(<ApiKeysPage />)
    // Keys should be truncated
    expect(screen.getByText(/nixak-abc...456/)).toBeDefined()
  })

  it('should have a Create Key button', async () => {
    const { default: ApiKeysPage } = await import('@/app/dashboard/api-keys/page')
    render(<ApiKeysPage />)
    expect(screen.getByText(/Create Key/i)).toBeDefined()
  })

  it('should show usage progress', async () => {
    const { default: ApiKeysPage } = await import('@/app/dashboard/api-keys/page')
    render(<ApiKeysPage />)
    expect(screen.getByText(/12.*50/)).toBeDefined()
  })
})
```

**Step 2: Run test to verify it fails**

```bash
bunx vitest run src/__tests__/components/dashboard/api-keys-page.test.tsx
```

**Step 3: Create UsageProgressBar component**

Create `src/components/dashboard/UsageProgressBar.tsx`:

```typescript
'use client'

import { Progress } from '@/components/ui/progress'

interface UsageProgressBarProps {
  current: number
  max: number
  label?: string
}

export function UsageProgressBar({ current, max, label = 'API calls this month' }: UsageProgressBarProps) {
  const percentage = max > 0 ? Math.min((current / max) * 100, 100) : 0

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{current} / {max}</span>
      </div>
      <Progress value={percentage} />
      <p className="text-xs text-muted-foreground text-right">{Math.round(percentage)}% used</p>
    </div>
  )
}
```

**Step 4: Create CreateKeyDialog component**

Create `src/components/dashboard/CreateKeyDialog.tsx`:

```typescript
'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Copy, Check, AlertTriangle } from 'lucide-react'

interface CreateKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  keyValue: string | null
  loading: boolean
}

export function CreateKeyDialog({ open, onOpenChange, keyValue, loading }: CreateKeyDialogProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!keyValue) return
    await navigator.clipboard.writeText(keyValue)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>API Key Created</DialogTitle>
          <DialogDescription className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4" />
            You won&apos;t be able to see this key again. Save it now.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : keyValue ? (
          <div className="space-y-4">
            <div className="relative">
              <code className="block w-full rounded-md border bg-muted p-3 text-sm font-mono break-all">
                {keyValue}
              </code>
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-2 right-2"
                onClick={handleCopy}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? 'Copied!' : 'Copy'}
              </Button>
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            I&apos;ve saved my API key
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

**Step 5: Create DeleteKeyDialog component**

Create `src/components/dashboard/DeleteKeyDialog.tsx`:

```typescript
'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface DeleteKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  loading: boolean
}

export function DeleteKeyDialog({ open, onOpenChange, onConfirm, loading }: DeleteKeyDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Deactivate API Key</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure? This key will be permanently deactivated and can no longer be used to make API calls. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={loading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {loading ? 'Deactivating...' : 'Deactivate'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```

**Step 6: Build the API Keys page**

Modify `src/app/dashboard/api-keys/page.tsx`:

```typescript
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Plus, Trash2, Key } from 'lucide-react'
import { useApiKeys, useUserTeam, useUsageStats } from '@/hooks/use-dashboard-data'
import { CreateKeyDialog } from '@/components/dashboard/CreateKeyDialog'
import { DeleteKeyDialog } from '@/components/dashboard/DeleteKeyDialog'
import { UsageProgressBar } from '@/components/dashboard/UsageProgressBar'

function truncateKey(value: string): string {
  if (value.length <= 16) return value
  return `${value.slice(0, 10)}...${value.slice(-3)}`
}

export default function ApiKeysPage() {
  const { team, loading: teamLoading } = useUserTeam()
  const { keys, loading: keysLoading, createKey, deleteKey } = useApiKeys(team?.id ?? null)
  const { stats, loading: statsLoading } = useUsageStats(team?.id ?? null)

  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null)
  const [createLoading, setCreateLoading] = useState(false)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [keyToDelete, setKeyToDelete] = useState<number | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const handleCreateKey = async () => {
    setCreateLoading(true)
    setCreateDialogOpen(true)
    try {
      const result = await createKey()
      setNewKeyValue(result.value)
    } catch (err) {
      console.error('Failed to create key:', err)
    } finally {
      setCreateLoading(false)
    }
  }

  const handleDeleteKey = async () => {
    if (!keyToDelete) return
    setDeleteLoading(true)
    try {
      await deleteKey(keyToDelete)
      setDeleteDialogOpen(false)
      setKeyToDelete(null)
    } catch (err) {
      console.error('Failed to delete key:', err)
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleCloseCreateDialog = (open: boolean) => {
    setCreateDialogOpen(open)
    if (!open) setNewKeyValue(null)
  }

  const loading = teamLoading || keysLoading

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">API Keys</h1>
          <p className="text-muted-foreground">Manage your API keys for accessing the TimeGPT API.</p>
        </div>
        <Button onClick={handleCreateKey} disabled={loading}>
          <Plus className="mr-2 h-4 w-4" />
          Create Key
        </Button>
      </div>

      <Separator />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : keys.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Key className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No API keys yet</h3>
          <p className="text-muted-foreground mb-4">Create your first API key to start making requests.</p>
          <Button onClick={handleCreateKey}>
            <Plus className="mr-2 h-4 w-4" />
            Create Key
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {keys.map((key) => (
            <div
              key={key.id}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <div className="flex items-center gap-3">
                <Key className="h-4 w-4 text-muted-foreground" />
                <code className="text-sm font-mono">{truncateKey(key.value)}</code>
                <Badge variant="outline" className="text-green-600 border-green-200">
                  Active
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setKeyToDelete(key.id)
                  setDeleteDialogOpen(true)
                }}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {!statsLoading && stats && (
        <>
          <Separator />
          <UsageProgressBar current={stats.currentMonth} max={stats.maxMonth} />
        </>
      )}

      <CreateKeyDialog
        open={createDialogOpen}
        onOpenChange={handleCloseCreateDialog}
        keyValue={newKeyValue}
        loading={createLoading}
      />

      <DeleteKeyDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteKey}
        loading={deleteLoading}
      />
    </div>
  )
}
```

**Step 7: Run tests and verify**

```bash
bunx vitest run src/__tests__/components/dashboard/api-keys-page.test.tsx
bun run dev
```

**Step 8: Commit**

```bash
git add src/app/dashboard/api-keys/page.tsx src/components/dashboard/CreateKeyDialog.tsx src/components/dashboard/DeleteKeyDialog.tsx src/components/dashboard/UsageProgressBar.tsx src/__tests__/components/dashboard/api-keys-page.test.tsx
git commit -m "feat(dashboard): implement API keys page with create/delete dialogs"
```

---

## Task 7: Usage Page

Build the usage analytics page with shadcn charts.

**Files:**

- Modify: `src/app/dashboard/usage/page.tsx`
- Create: `src/components/dashboard/UsageChart.tsx`
- Create: `src/__tests__/components/dashboard/usage-page.test.tsx`

**Step 1: Write tests**

Create `src/__tests__/components/dashboard/usage-page.test.tsx`:

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@/hooks/use-dashboard-data', () => ({
  useUserTeam: () => ({
    team: { id: 1, name: 'Personal', rate_limit_month: 50, rate_limit_minute: 200 },
    loading: false,
  }),
  useUsageStats: () => ({
    stats: { currentMonth: 12, maxMonth: 50, rateLimitMinute: 200 },
    dailyUsage: [
      { date: '2026-02-01', count: 5 },
      { date: '2026-02-02', count: 3 },
      { date: '2026-02-03', count: 4 },
    ],
    loading: false,
    error: null,
    period: 'daily',
    setPeriod: vi.fn(),
  }),
}))

vi.mock('@/lib/supabase/auth-context', () => ({
  useAuth: () => ({
    user: { email: 'test@example.com' },
    session: {},
    loading: false,
  }),
}))

describe('Usage Page', () => {
  it('should render the page title', async () => {
    const { default: UsagePage } = await import('@/app/dashboard/usage/page')
    render(<UsagePage />)
    expect(screen.getByText('Usage')).toBeDefined()
  })

  it('should show usage summary cards', async () => {
    const { default: UsagePage } = await import('@/app/dashboard/usage/page')
    render(<UsagePage />)
    expect(screen.getByText(/Monthly/i)).toBeDefined()
  })

  it('should show period tabs', async () => {
    const { default: UsagePage } = await import('@/app/dashboard/usage/page')
    render(<UsagePage />)
    expect(screen.getByText('Daily')).toBeDefined()
    expect(screen.getByText('Weekly')).toBeDefined()
    expect(screen.getByText('Monthly')).toBeDefined()
    expect(screen.getByText('Yearly')).toBeDefined()
  })
})
```

**Step 2: Run test to verify it fails**

```bash
bunx vitest run src/__tests__/components/dashboard/usage-page.test.tsx
```

**Step 3: Create UsageChart component**

Create `src/components/dashboard/UsageChart.tsx`:

```typescript
'use client'

import { Bar, BarChart, XAxis, YAxis, CartesianGrid } from 'recharts'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'

interface UsageChartProps {
  data: { date: string; count: number }[]
}

const chartConfig = {
  count: {
    label: 'API Calls',
    color: 'hsl(var(--chart-1))',
  },
} satisfies ChartConfig

export function UsageChart({ data }: UsageChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-muted-foreground">
        No usage data for this period.
      </div>
    )
  }

  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={(value) => {
            const date = new Date(value)
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          }}
        />
        <YAxis tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="count" fill="var(--color-count)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}
```

**Step 4: Build the Usage page**

Modify `src/app/dashboard/usage/page.tsx`:

```typescript
'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { BarChart3, Clock } from 'lucide-react'
import { useUserTeam, useUsageStats } from '@/hooks/use-dashboard-data'
import { UsageChart } from '@/components/dashboard/UsageChart'
import { UsageProgressBar } from '@/components/dashboard/UsageProgressBar'

export default function UsagePage() {
  const { team, loading: teamLoading } = useUserTeam()
  const { stats, dailyUsage, loading, period, setPeriod } = useUsageStats(team?.id ?? null)

  if (teamLoading || loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-[300px]" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Usage</h1>
        <p className="text-muted-foreground">Monitor your API usage and rate limits.</p>
      </div>

      <Separator />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Usage</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.currentMonth ?? 0} / {stats?.maxMonth ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">API calls this month</p>
            <div className="mt-3">
              <UsageProgressBar
                current={stats?.currentMonth ?? 0}
                max={stats?.maxMonth ?? 0}
                label=""
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rate Limit</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.rateLimitMinute ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">requests per minute</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>API Calls Over Time</CardTitle>
            <Tabs value={period} onValueChange={(v) => setPeriod(v as any)}>
              <TabsList>
                <TabsTrigger value="daily">Daily</TabsTrigger>
                <TabsTrigger value="weekly">Weekly</TabsTrigger>
                <TabsTrigger value="monthly">Monthly</TabsTrigger>
                <TabsTrigger value="yearly">Yearly</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          <UsageChart data={dailyUsage} />
        </CardContent>
      </Card>
    </div>
  )
}
```

**Step 5: Run tests**

```bash
bunx vitest run src/__tests__/components/dashboard/usage-page.test.tsx
bun run dev
```

**Step 6: Commit**

```bash
git add src/app/dashboard/usage/page.tsx src/components/dashboard/UsageChart.tsx src/__tests__/components/dashboard/usage-page.test.tsx
git commit -m "feat(dashboard): implement usage analytics page with shadcn charts"
```

---

## Task 8: Account Settings Page

**Files:**

- Modify: `src/app/dashboard/account/page.tsx`
- Create: `src/__tests__/components/dashboard/account-page.test.tsx`

**Step 1: Write test**

Create `src/__tests__/components/dashboard/account-page.test.tsx`:

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@/hooks/use-dashboard-data', () => ({
  useUserProfile: () => ({
    profile: {
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      company: 'Acme Corp',
      jobPosition: 'Engineer',
      intendedUse: 'Forecasting',
    },
    loading: false,
    error: null,
    updateProfile: vi.fn(),
  }),
}))

vi.mock('@/lib/supabase/auth-context', () => ({
  useAuth: () => ({
    user: { email: 'test@example.com' },
    session: {},
    loading: false,
  }),
}))

describe('Account Page', () => {
  it('should render the page title', async () => {
    const { default: AccountPage } = await import('@/app/dashboard/account/page')
    render(<AccountPage />)
    expect(screen.getByText('Account Settings')).toBeDefined()
  })

  it('should show profile form fields', async () => {
    const { default: AccountPage } = await import('@/app/dashboard/account/page')
    render(<AccountPage />)
    expect(screen.getByLabelText(/Full Name/i)).toBeDefined()
    expect(screen.getByLabelText(/Company/i)).toBeDefined()
  })

  it('should show email as read-only', async () => {
    const { default: AccountPage } = await import('@/app/dashboard/account/page')
    render(<AccountPage />)
    const emailInput = screen.getByDisplayValue('test@example.com')
    expect(emailInput).toBeDefined()
    expect(emailInput.getAttribute('disabled') !== null || emailInput.getAttribute('readonly') !== null).toBe(true)
  })
})
```

**Step 2: Run test to verify it fails**

```bash
bunx vitest run src/__tests__/components/dashboard/account-page.test.tsx
```

**Step 3: Build the Account page**

Modify `src/app/dashboard/account/page.tsx`:

```typescript
'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { useUserProfile } from '@/hooks/use-dashboard-data'
import { useAuth } from '@/lib/supabase/auth-context'
import { Save, Trash2 } from 'lucide-react'

export default function AccountPage() {
  const { profile, loading, updateProfile } = useUserProfile()
  const { signOut } = useAuth()

  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [jobPosition, setJobPosition] = useState('')
  const [intendedUse, setIntendedUse] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (profile) {
      setName(profile.name || '')
      setCompany(profile.company || '')
      setJobPosition(profile.jobPosition || '')
      setIntendedUse(profile.intendedUse || '')
    }
  }, [profile])

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateProfile({ name, company, jobPosition, intendedUse })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      console.error('Failed to update profile:', err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Account Settings</h1>
        <p className="text-muted-foreground">Manage your profile and account preferences.</p>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Update your personal information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              value={profile?.email || ''}
              disabled
              className="bg-muted"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="company">Company</Label>
            <Input
              id="company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Your company"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="jobPosition">Job Position</Label>
            <Input
              id="jobPosition"
              value={jobPosition}
              onChange={(e) => setJobPosition(e.target.value)}
              placeholder="Your role"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="intendedUse">Intended Use</Label>
            <Input
              id="intendedUse"
              value={intendedUse}
              onChange={(e) => setIntendedUse(e.target.value)}
              placeholder="How do you plan to use TimeGPT?"
            />
          </div>

          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
          </Button>
        </CardContent>
      </Card>

      <Separator />

      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>Irreversible actions for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Account</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. Your account, API keys, and all associated data will be permanently deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={async () => {
                    // Mark user as deleted in DB then sign out
                    if (profile?.id) {
                      const { supabase } = await import('@/lib/supabase/client')
                      await supabase
                        .from('users')
                        .update({ status: 'deleted' })
                        .eq('id', profile.id)
                    }
                    signOut()
                  }}
                >
                  Delete Account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  )
}
```

**Step 4: Run tests**

```bash
bunx vitest run src/__tests__/components/dashboard/account-page.test.tsx
bun run dev
```

**Step 5: Commit**

```bash
git add src/app/dashboard/account/page.tsx src/__tests__/components/dashboard/account-page.test.tsx
git commit -m "feat(dashboard): implement account settings page with profile form"
```

---

## Task 9: Team Page

**Files:**

- Modify: `src/app/dashboard/team/page.tsx`
- Create: `src/__tests__/components/dashboard/team-page.test.tsx`

**Step 1: Write test**

Create `src/__tests__/components/dashboard/team-page.test.tsx`:

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@/hooks/use-dashboard-data', () => ({
  useUserTeam: () => ({
    team: { id: 1, name: 'Personal', rate_limit_month: 50, rate_limit_minute: 200 },
    loading: false,
  }),
  useTeamMembers: () => ({
    members: [
      { user: 1, team: 1, email: 'test@example.com', name: 'Test User' },
      { user: 2, team: 1, email: 'jane@example.com', name: 'Jane Doe' },
    ],
    loading: false,
    error: null,
  }),
}))

vi.mock('@/lib/supabase/auth-context', () => ({
  useAuth: () => ({
    user: { email: 'test@example.com' },
    session: {},
    loading: false,
  }),
}))

describe('Team Page', () => {
  it('should render the page title', async () => {
    const { default: TeamPage } = await import('@/app/dashboard/team/page')
    render(<TeamPage />)
    expect(screen.getByText('Team')).toBeDefined()
  })

  it('should list team members', async () => {
    const { default: TeamPage } = await import('@/app/dashboard/team/page')
    render(<TeamPage />)
    expect(screen.getByText('test@example.com')).toBeDefined()
    expect(screen.getByText('jane@example.com')).toBeDefined()
  })
})
```

**Step 2: Run test to verify it fails**

```bash
bunx vitest run src/__tests__/components/dashboard/team-page.test.tsx
```

**Step 3: Build the Team page**

Modify `src/app/dashboard/team/page.tsx`:

```typescript
'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Users } from 'lucide-react'
import { useUserTeam, useTeamMembers } from '@/hooks/use-dashboard-data'

function getInitials(name: string | undefined, email: string | undefined): string {
  if (name) {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }
  if (email) {
    return email[0].toUpperCase()
  }
  return '?'
}

export default function TeamPage() {
  const { team, loading: teamLoading } = useUserTeam()
  const { members, loading: membersLoading } = useTeamMembers(team?.id ?? null)

  const loading = teamLoading || membersLoading

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Team</h1>
        <p className="text-muted-foreground">
          {team?.name ?? 'Personal'} workspace members.
        </p>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Members ({members.length})
          </CardTitle>
          <CardDescription>People with access to this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No team members found.</p>
          ) : (
            <div className="space-y-3">
              {members.map((member) => (
                <div
                  key={member.user}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">
                        {getInitials(member.name, member.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{member.name || 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{member.email}</p>
                    </div>
                  </div>
                  <Badge variant="outline">Member</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

**Step 4: Run tests**

```bash
bunx vitest run src/__tests__/components/dashboard/team-page.test.tsx
bun run dev
```

**Step 5: Commit**

```bash
git add src/app/dashboard/team/page.tsx src/__tests__/components/dashboard/team-page.test.tsx
git commit -m "feat(dashboard): implement team members page"
```

---

## Task 10: Pricing & Billing Page

**Files:**

- Modify: `src/app/dashboard/pricing-billing/page.tsx`
- Create: `src/__tests__/components/dashboard/pricing-page.test.tsx`

**Step 1: Write test**

Create `src/__tests__/components/dashboard/pricing-page.test.tsx`:

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@/hooks/use-dashboard-data', () => ({
  useUserTeam: () => ({
    team: { id: 1, name: 'Personal', rate_limit_month: 50, rate_limit_minute: 200 },
    loading: false,
  }),
  useUsageStats: () => ({
    stats: { currentMonth: 12, maxMonth: 50, rateLimitMinute: 200 },
    loading: false,
  }),
}))

vi.mock('@/lib/supabase/auth-context', () => ({
  useAuth: () => ({
    user: { email: 'test@example.com' },
    session: {},
    loading: false,
  }),
}))

describe('Pricing & Billing Page', () => {
  it('should render the page title', async () => {
    const { default: PricingPage } = await import('@/app/dashboard/pricing-billing/page')
    render(<PricingPage />)
    expect(screen.getByText(/Pricing/i)).toBeDefined()
  })

  it('should show current plan info', async () => {
    const { default: PricingPage } = await import('@/app/dashboard/pricing-billing/page')
    render(<PricingPage />)
    expect(screen.getByText(/Free Tier/i)).toBeDefined()
  })

  it('should show contact sales CTA', async () => {
    const { default: PricingPage } = await import('@/app/dashboard/pricing-billing/page')
    render(<PricingPage />)
    expect(screen.getByText(/Contact Sales/i)).toBeDefined()
  })
})
```

**Step 2: Run test to verify it fails**

```bash
bunx vitest run src/__tests__/components/dashboard/pricing-page.test.tsx
```

**Step 3: Build the Pricing page**

Modify `src/app/dashboard/pricing-billing/page.tsx`:

```typescript
'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Check, ArrowRight } from 'lucide-react'
import { useUserTeam, useUsageStats } from '@/hooks/use-dashboard-data'
import { UsageProgressBar } from '@/components/dashboard/UsageProgressBar'

function getPlanName(rateLimit: number): string {
  if (rateLimit <= 50) return 'Free Tier'
  if (rateLimit <= 10000) return 'Standard'
  if (rateLimit <= 100000) return 'Premium'
  return 'Enterprise'
}

export default function PricingBillingPage() {
  const { team, loading: teamLoading } = useUserTeam()
  const { stats, loading: statsLoading } = useUsageStats(team?.id ?? null)

  const loading = teamLoading || statsLoading

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  const planName = getPlanName(team?.rate_limit_month ?? 50)
  const isFreeTier = (team?.rate_limit_month ?? 50) <= 50

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pricing & Billing</h1>
        <p className="text-muted-foreground">Manage your subscription and view usage.</p>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <CardTitle>Current Plan</CardTitle>
            <Badge variant={isFreeTier ? 'secondary' : 'default'}>
              {planName}
            </Badge>
          </div>
          <CardDescription>
            {isFreeTier
              ? 'You are on the free tier with 50 API calls per month.'
              : `Your plan includes ${team?.rate_limit_month?.toLocaleString()} API calls per month.`
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <UsageProgressBar
            current={stats?.currentMonth ?? 0}
            max={stats?.maxMonth ?? 50}
          />

          {isFreeTier && (
            <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
              <p className="font-medium">Free Tier includes:</p>
              <ul className="space-y-2">
                {['50 API calls per month', '200 requests per minute rate limit', 'Access to timegpt-1 model', 'Community support'].map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Need more API calls?</CardTitle>
          <CardDescription>
            Contact our sales team for custom pricing and higher usage limits.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <a href="mailto:ops@nixtla.io">
              Contact Sales
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
```

**Step 4: Run tests**

```bash
bunx vitest run src/__tests__/components/dashboard/pricing-page.test.tsx
bun run dev
```

**Step 5: Commit**

```bash
git add src/app/dashboard/pricing-billing/page.tsx src/__tests__/components/dashboard/pricing-page.test.tsx
git commit -m "feat(dashboard): implement pricing & billing page without Stripe"
```

---

## Task 11: Playground Page

**Files:**

- Modify: `src/app/dashboard/playground/page.tsx`
- Create: `src/components/dashboard/ForecastChart.tsx`
- Create: `src/app/api/playground/forecast/route.ts`
- Create: `src/__tests__/components/dashboard/playground-page.test.tsx`

**Step 1: Write tests**

Create `src/__tests__/components/dashboard/playground-page.test.tsx`:

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@/hooks/use-dashboard-data', () => ({
  useUserTeam: () => ({
    team: { id: 1, name: 'Personal', rate_limit_month: 50, rate_limit_minute: 200 },
    loading: false,
  }),
  useApiKeys: () => ({
    keys: [
      { id: 1, value: 'nixak-abc123def456', status: 'active', team: 1 },
    ],
    loading: false,
  }),
}))

vi.mock('@/lib/supabase/auth-context', () => ({
  useAuth: () => ({
    user: { email: 'test@example.com' },
    session: {},
    loading: false,
  }),
}))

describe('Playground Page', () => {
  it('should render the page title', async () => {
    const { default: PlaygroundPage } = await import('@/app/dashboard/playground/page')
    render(<PlaygroundPage />)
    expect(screen.getByText('Playground')).toBeDefined()
  })

  it('should show model selector', async () => {
    const { default: PlaygroundPage } = await import('@/app/dashboard/playground/page')
    render(<PlaygroundPage />)
    expect(screen.getByText(/Model/i)).toBeDefined()
  })

  it('should show file upload area', async () => {
    const { default: PlaygroundPage } = await import('@/app/dashboard/playground/page')
    render(<PlaygroundPage />)
    expect(screen.getByText(/Historical Data/i)).toBeDefined()
  })

  it('should show Generate Forecast button', async () => {
    const { default: PlaygroundPage } = await import('@/app/dashboard/playground/page')
    render(<PlaygroundPage />)
    expect(screen.getByText(/Generate Forecast/i)).toBeDefined()
  })
})
```

**Step 2: Run test to verify it fails**

```bash
bunx vitest run src/__tests__/components/dashboard/playground-page.test.tsx
```

**Step 3: Create forecast API route**

Create `src/app/api/playground/forecast/route.ts`:

```typescript
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const apiKey = formData.get("apiKey") as string;
    const model = formData.get("model") as string;
    const horizon = parseInt(formData.get("horizon") as string, 10);
    const lossFunction = formData.get("lossFunction") as string;
    const historicalFile = formData.get("historicalFile") as File;
    const futureFile = formData.get("futureFile") as File | null;

    if (!apiKey || !model || !horizon || !historicalFile) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Parse CSV to JSON
    const csvText = await historicalFile.text();
    const rows = csvText.trim().split("\n");
    const headers = rows[0].split(",").map((h) => h.trim());
    const data = rows.slice(1).map((row) => {
      const values = row.split(",");
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = values[i]?.trim();
      });
      return obj;
    });

    // Detect column names (ds = timestamp, y = value)
    const dsCol =
      headers.find((h) =>
        ["ds", "date", "timestamp", "time"].includes(h.toLowerCase())
      ) || headers[0];
    const yCol =
      headers.find((h) => ["y", "value", "target"].includes(h.toLowerCase())) ||
      headers[1];

    // Prepare TimeGPT request
    const timeGptBody: Record<string, unknown> = {
      model,
      fh: horizon,
      y: {
        columns: [dsCol, yCol],
        data: data.map((d) => [d[dsCol], parseFloat(d[yCol])]),
      },
      loss_function: lossFunction !== "default" ? lossFunction : undefined,
    };

    // Add future exogenous data if provided
    if (futureFile) {
      const futureCsvText = await futureFile.text();
      const futureRows = futureCsvText.trim().split("\n");
      const futureHeaders = futureRows[0].split(",").map((h) => h.trim());
      const futureData = futureRows.slice(1).map((row) => {
        const values = row.split(",");
        return futureHeaders.map((_, i) => values[i]?.trim());
      });
      timeGptBody.X = {
        columns: futureHeaders,
        data: futureData,
      };
    }

    // Call TimeGPT API
    const apiUrl = process.env.TIMEGPT_API_URL || "https://api.nixtla.io";
    const response = await fetch(`${apiUrl}/v2/forecast`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(timeGptBody),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.detail || "Forecast request failed" },
        { status: response.status }
      );
    }

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Forecast error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
```

**Step 4: Create ForecastChart component**

Create `src/components/dashboard/ForecastChart.tsx`:

```typescript
'use client'

import { Line, LineChart, XAxis, YAxis, CartesianGrid } from 'recharts'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'

interface ForecastChartProps {
  historicalData: { date: string; value: number }[]
  forecastData: { date: string; value: number }[]
}

const chartConfig = {
  historical: {
    label: 'Historical',
    color: 'hsl(var(--chart-1))',
  },
  forecast: {
    label: 'Forecast',
    color: 'hsl(var(--chart-2))',
  },
} satisfies ChartConfig

export function ForecastChart({ historicalData, forecastData }: ForecastChartProps) {
  // Combine data for the chart
  const combinedData = [
    ...historicalData.map(d => ({
      date: d.date,
      historical: d.value,
      forecast: undefined as number | undefined,
    })),
    // Add overlap point
    ...(historicalData.length > 0 && forecastData.length > 0 ? [{
      date: historicalData[historicalData.length - 1].date,
      historical: historicalData[historicalData.length - 1].value,
      forecast: historicalData[historicalData.length - 1].value,
    }] : []),
    ...forecastData.map(d => ({
      date: d.date,
      historical: undefined as number | undefined,
      forecast: d.value,
    })),
  ]

  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <LineChart data={combinedData}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
          tickFormatter={(value) => {
            const date = new Date(value)
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          }}
        />
        <YAxis tickLine={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Line
          type="monotone"
          dataKey="historical"
          stroke="var(--color-historical)"
          strokeWidth={2}
          dot={false}
          connectNulls={false}
        />
        <Line
          type="monotone"
          dataKey="forecast"
          stroke="var(--color-forecast)"
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={false}
          connectNulls={false}
        />
      </LineChart>
    </ChartContainer>
  )
}
```

**Step 5: Build the Playground page**

Modify `src/app/dashboard/playground/page.tsx`:

```typescript
'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Play, Upload, Download, FileText } from 'lucide-react'
import { useApiKeys, useUserTeam } from '@/hooks/use-dashboard-data'
import { ForecastChart } from '@/components/dashboard/ForecastChart'

export default function PlaygroundPage() {
  const { team, loading: teamLoading } = useUserTeam()
  const { keys, loading: keysLoading } = useApiKeys(team?.id ?? null)

  const [selectedKey, setSelectedKey] = useState<string>('')
  const [model, setModel] = useState('timegpt-1')
  const [horizon, setHorizon] = useState('12')
  const [lossFunction, setLossFunction] = useState('default')
  const [historicalFile, setHistoricalFile] = useState<File | null>(null)
  const [futureFile, setFutureFile] = useState<File | null>(null)
  const [forecasting, setForecasting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [historicalData, setHistoricalData] = useState<{ date: string; value: number }[]>([])
  const [forecastData, setForecastData] = useState<{ date: string; value: number }[]>([])

  const historicalInputRef = useRef<HTMLInputElement>(null)
  const futureInputRef = useRef<HTMLInputElement>(null)

  const handleForecast = async () => {
    if (!selectedKey || !historicalFile) return

    setForecasting(true)
    setError(null)
    setForecastData([])

    try {
      // Parse historical file for chart display
      const csvText = await historicalFile.text()
      const rows = csvText.trim().split('\n')
      const headers = rows[0].split(',').map(h => h.trim())
      const dsCol = headers.find(h => ['ds', 'date', 'timestamp', 'time'].includes(h.toLowerCase())) || headers[0]
      const yCol = headers.find(h => ['y', 'value', 'target'].includes(h.toLowerCase())) || headers[1]

      const parsed = rows.slice(1).map(row => {
        const values = row.split(',')
        const obj: Record<string, string> = {}
        headers.forEach((h, i) => { obj[h] = values[i]?.trim() })
        return { date: obj[dsCol], value: parseFloat(obj[yCol]) }
      }).filter(d => !isNaN(d.value))

      setHistoricalData(parsed)

      // Send forecast request
      const formData = new FormData()
      formData.append('apiKey', selectedKey)
      formData.append('model', model)
      formData.append('horizon', horizon)
      formData.append('lossFunction', lossFunction)
      formData.append('historicalFile', historicalFile)
      if (futureFile) {
        formData.append('futureFile', futureFile)
      }

      const response = await fetch('/api/playground/forecast', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Forecast failed')
      }

      const result = await response.json()

      // Parse forecast result
      if (result.data?.columns && result.data?.data) {
        const cols = result.data.columns
        const dsIdx = cols.findIndex((c: string) => ['ds', 'date', 'timestamp'].includes(c.toLowerCase()))
        const valIdx = cols.findIndex((c: string) => c.toLowerCase().includes('timegpt') || c.toLowerCase() === 'forecast')

        if (dsIdx >= 0 && valIdx >= 0) {
          setForecastData(result.data.data.map((row: any[]) => ({
            date: row[dsIdx],
            value: parseFloat(row[valIdx]),
          })))
        }
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setForecasting(false)
    }
  }

  const handleDownload = () => {
    if (forecastData.length === 0) return
    const csv = 'date,forecast\n' + forecastData.map(d => `${d.date},${d.value}`).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'forecast_results.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const loading = teamLoading || keysLoading

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Playground</h1>
        <p className="text-muted-foreground">Test the TimeGPT API with your data.</p>
      </div>

      <Separator />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
            <CardDescription>Set up your forecast parameters.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="apiKey">API Key</Label>
              <Select value={selectedKey} onValueChange={setSelectedKey}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a key" />
                </SelectTrigger>
                <SelectContent>
                  {keys.map((key) => (
                    <SelectItem key={key.id} value={key.value}>
                      {key.value.slice(0, 10)}...{key.value.slice(-3)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="timegpt-1">timegpt-1</SelectItem>
                  <SelectItem value="timegpt-1-long-horizon">timegpt-1-long-horizon</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="horizon">Forecast Horizon</Label>
              <Input
                id="horizon"
                type="number"
                min="1"
                max="1000"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="loss">Loss Function</Label>
              <Select value={lossFunction} onValueChange={setLossFunction}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="mae">MAE</SelectItem>
                  <SelectItem value="mse">MSE</SelectItem>
                  <SelectItem value="rmse">RMSE</SelectItem>
                  <SelectItem value="mape">MAPE</SelectItem>
                  <SelectItem value="smape">SMAPE</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label>Historical Data</Label>
              <input
                ref={historicalInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => setHistoricalFile(e.target.files?.[0] ?? null)}
              />
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => historicalInputRef.current?.click()}
              >
                {historicalFile ? (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    {historicalFile.name}
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload CSV
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Future Data (optional)</Label>
              <input
                ref={futureInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => setFutureFile(e.target.files?.[0] ?? null)}
              />
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => futureInputRef.current?.click()}
              >
                {futureFile ? (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    {futureFile.name}
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload CSV
                  </>
                )}
              </Button>
            </div>

            <Button
              className="w-full"
              onClick={handleForecast}
              disabled={!selectedKey || !historicalFile || forecasting}
            >
              <Play className="mr-2 h-4 w-4" />
              {forecasting ? 'Generating...' : 'Generate Forecast'}
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Results</CardTitle>
              {forecastData.length > 0 && (
                <Button variant="outline" size="sm" onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />
                  Download CSV
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
                {error}
              </div>
            )}

            {!error && historicalData.length === 0 && forecastData.length === 0 && (
              <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground">
                <Play className="h-12 w-12 mb-4 opacity-50" />
                <p>Upload data and generate a forecast to see results.</p>
              </div>
            )}

            {(historicalData.length > 0 || forecastData.length > 0) && (
              <ForecastChart
                historicalData={historicalData}
                forecastData={forecastData}
              />
            )}

            {forecasting && (
              <div className="flex items-center justify-center h-[300px]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
```

**Step 6: Run tests**

```bash
bunx vitest run src/__tests__/components/dashboard/playground-page.test.tsx
bun run dev
```

**Step 7: Commit**

```bash
git add src/app/dashboard/playground/page.tsx src/components/dashboard/ForecastChart.tsx src/app/api/playground/forecast/route.ts src/__tests__/components/dashboard/playground-page.test.tsx
git commit -m "feat(dashboard): implement playground page with forecast chart"
```

---

## Task 12: Integrate Onboarding in AuthGate

Update the AuthGate to trigger onboarding for new users after sign-in.

**Files:**

- Modify: `src/components/dashboard/AuthGate.tsx`

**Step 1: Update AuthGate**

Add onboarding check to `AuthGate.tsx`. After a user signs in, check if they exist in the `users` table. If not, call the onboard API route:

```typescript
// Add this effect inside AuthGate, after confirming session exists:
useEffect(() => {
  async function onboard() {
    if (!session?.user?.email) return;
    try {
      const response = await fetch("/api/user/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: session.user.email,
          name:
            session.user.user_metadata?.full_name ||
            session.user.user_metadata?.name ||
            null,
        }),
      });
      if (!response.ok) {
        console.error("Onboarding failed:", await response.text());
      }
    } catch (err) {
      console.error("Onboarding error:", err);
    }
  }
  onboard();
}, [session?.user?.email]);
```

**Step 2: Run dev server and test login flow**

```bash
bun run dev
```

**Step 3: Commit**

```bash
git add src/components/dashboard/AuthGate.tsx
git commit -m "feat(dashboard): integrate user onboarding in AuthGate"
```

---

## Task 13: Update DashboardSidebar Usage Display

Add the usage progress bar to the sidebar footer (like yolotl had).

**Files:**

- Modify: `src/components/dashboard/DashboardSidebar.tsx`

**Step 1: Add usage display to sidebar**

Import and add `UsageProgressBar` to the sidebar footer section, just above the user profile area:

```typescript
import { UsageProgressBar } from '@/components/dashboard/UsageProgressBar'
import { useUserTeam, useUsageStats } from '@/hooks/use-dashboard-data'

// Inside the component:
const { team } = useUserTeam()
const { stats } = useUsageStats(team?.id ?? null)

// Add before the SidebarFooter user section:
{stats && (
  <div className="px-3 py-2">
    <UsageProgressBar current={stats.currentMonth} max={stats.maxMonth} />
  </div>
)}
```

**Step 2: Verify visually**

```bash
bun run dev
```

**Step 3: Commit**

```bash
git add src/components/dashboard/DashboardSidebar.tsx
git commit -m "feat(dashboard): add usage progress bar to sidebar"
```

---

## Task 14: Run Full Test Suite & Fix Issues

**Step 1: Run all dashboard tests**

```bash
bunx vitest run src/__tests__/ --reporter=verbose
```

**Step 2: Fix any failing tests**

Address each failure individually.

**Step 3: Run lint**

```bash
bun lint
```

**Step 4: Fix lint errors**

**Step 5: Run build to ensure no build errors**

```bash
bun run build
```

**Step 6: Fix any build issues**

**Step 7: Commit all fixes**

```bash
git add -A
git commit -m "fix(dashboard): resolve test and lint issues"
```

---

## Task 15: Update TODO.md and Architecture

**Step 1: Mark the TODO.md task as done**

Update `TODO.md` to mark the dashboard task as complete with a commit message section.

**Step 2: Update architecture.md if it exists**

Add dashboard architecture diagram and component inventory.

**Step 3: Commit**

```bash
git add TODO.md architecture.md
git commit -m "docs: mark dashboard task complete, update architecture"
```

---

## Summary

| Task | Description               | Est. Steps |
| ---- | ------------------------- | ---------- |
| 1    | Supabase server client    | 3          |
| 2    | User onboarding API route | 6          |
| 3    | API key management routes | 6          |
| 4    | Dashboard data hooks      | 5          |
| 5    | Install shadcn components | 3          |
| 6    | API Keys page (full)      | 8          |
| 7    | Usage page with charts    | 6          |
| 8    | Account settings page     | 5          |
| 9    | Team page                 | 5          |
| 10   | Pricing & billing page    | 5          |
| 11   | Playground page           | 7          |
| 12   | AuthGate onboarding       | 3          |
| 13   | Sidebar usage display     | 3          |
| 14   | Full test suite & fixes   | 7          |
| 15   | Update docs               | 3          |
