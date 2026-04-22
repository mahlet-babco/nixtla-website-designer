# Admin Panel & Nav Fixes Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix dashboard nav styling (darker hover, wider sidebar) and build a full admin panel at `/admin` with user management, rate limit editing, and auto-expiring rate limit overrides.

**Architecture:** The admin panel reuses the existing Sidebar UI primitives with a dedicated `AdminSidebar` component. User data is fetched via new admin API routes secured with service-role client. Rate limit overrides are stored in a new `rate_limit_overrides` DB table and reverted by a daily Vercel Cron job.

**Tech Stack:** Next.js 16 App Router, Supabase (PostgreSQL), Vercel Cron, shadcn/ui, TailwindCSS v4

---

## Task 1: Nav Styling Fixes (hover color + sidebar width)

**Files:**
- Modify: `src/components/dashboard/DashboardSidebar.tsx` (hover classes)
- Modify: `src/components/ui/sidebar.jsx` (width constant)

**Step 1: Update sidebar width**

In `src/components/ui/sidebar.jsx`, change line 29:
```javascript
// Before:
const SIDEBAR_WIDTH = "18rem"
// After:
const SIDEBAR_WIDTH = "20rem"
```

Also update mobile width on line 30:
```javascript
// Before:
const SIDEBAR_WIDTH_MOBILE = "18rem"
// After:
const SIDEBAR_WIDTH_MOBILE = "20rem"
```

**Step 2: Update nav item hover colors**

In `src/components/dashboard/DashboardSidebar.tsx`, find all occurrences of `hover:bg-muted` in nav items (around lines 291, 321, 352, 282) and change to `hover:bg-muted-foreground/10`. Specifically:

1. **Nav items** (line ~291): `"text-sidebar-foreground hover:bg-muted"` → `"text-sidebar-foreground hover:bg-muted-foreground/10"`

2. **Learn more external links** (line ~321): `"hover:bg-muted"` → `"hover:bg-muted-foreground/10"`

3. **Learn more action buttons** (line ~282): `"hover:bg-muted"` → `"hover:bg-muted-foreground/10"`

4. **Usage progress bar button** (line ~352): `"hover:bg-muted"` → `"hover:bg-muted-foreground/10"` (also update the `bg-muted/50` to `bg-muted-foreground/5` for consistency)

5. **Account trigger button** (line ~367): `"hover:bg-muted"` → `"hover:bg-muted-foreground/10"`

6. **Team selector trigger** (line ~211): `"hover:bg-muted"` → `"hover:bg-muted-foreground/10"`

**Step 3: Verify and commit**

Run: `bun run build`
Expected: Clean build

```bash
git add src/components/dashboard/DashboardSidebar.tsx src/components/ui/sidebar.jsx
git commit -m "style: darker nav hover, wider sidebar (20rem)"
```

---

## Task 2: LoginForm admin redirect

**Files:**
- Modify: `src/components/dashboard/LoginForm.tsx`

**Step 1: Fix OAuth redirect**

In `LoginForm.tsx`, the `handleOAuthLogin` function (line 112) hardcodes redirect to `/dashboard`. Fix by detecting the current path:

```typescript
// In handleOAuthLogin, replace:
redirectTo: `${window.location.origin}/dashboard`,

// With:
redirectTo: `${window.location.origin}${window.location.pathname.startsWith("/admin") ? "/admin" : "/dashboard"}`,
```

**Step 2: Verify and commit**

Run: `bun run build`

```bash
git add src/components/dashboard/LoginForm.tsx
git commit -m "fix: login redirects to /admin when on admin route"
```

---

## Task 3: AdminSidebar component

**Files:**
- Create: `src/components/admin/AdminSidebar.tsx`
- Modify: `src/app/admin/layout.tsx`

**Step 1: Create AdminSidebar**

Create `src/components/admin/AdminSidebar.tsx`:

```tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Users, LogOut, ChevronUp } from "lucide-react";
import { useAuth } from "@/lib/supabase/auth-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin/users", label: "Users", icon: Users },
];

function getInitials(fullName: string | null, email: string): string {
  if (fullName) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  return email.split("@")[0].slice(0, 2).toUpperCase();
}

export function AdminSidebar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  const userEmail = user?.email || "";
  const userFullName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    null;
  const userInitials = getInitials(userFullName, userEmail);
  const userAvatarUrl =
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    null;

  return (
    <Sidebar>
      <SidebarHeader className="p-4 space-y-3">
        <Link href="/admin" className="flex items-center gap-2">
          <Image
            src="/img/logo/full-white.svg"
            alt="Nixtla"
            className="h-5 invert dark:invert-0"
            width={100}
            height={20}
          />
          <span className="text-xs font-mono uppercase text-muted-foreground">Admin</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-4">
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 h-10 text-sm font-medium transition-colors w-full",
                        isActive
                          ? "bg-foreground text-background"
                          : "text-sidebar-foreground hover:bg-muted-foreground/10"
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-2">
        <div className="w-full [&>button]:w-full [&>button]:mb-0">
          <ThemeToggle />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm font-sans normal-case hover:bg-muted-foreground/10 transition-colors">
              <Avatar className="h-7 w-7">
                {userAvatarUrl && (
                  <AvatarImage src={userAvatarUrl} alt={userEmail} />
                )}
                <AvatarFallback className="bg-muted-foreground/20 text-foreground text-xs font-medium">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <span className="flex-1 text-left truncate">
                {userFullName && (
                  <span className="block text-sm font-medium truncate">
                    {userFullName}
                  </span>
                )}
                <span className="block text-xs text-muted-foreground truncate">
                  {userEmail}
                </span>
              </span>
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width)">
            <DropdownMenuItem
              variant="destructive"
              onClick={signOut}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
```

**Step 2: Update admin layout**

Replace contents of `src/app/admin/layout.tsx`:

```tsx
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthProvider } from "@/lib/supabase/auth-context";
import { AdminGate } from "@/components/dashboard/AdminGate";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import type { ReactNode } from "react";

export const metadata = {
  title: {
    template: "%s | Nixtla Admin",
    default: "Admin | Nixtla",
  },
  description: "Nixtla admin panel for internal team management",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div data-layout="no-navbar">
      <AuthProvider>
        <AdminGate>
          <SidebarProvider>
            <AdminSidebar />
            <SidebarInset>
              <header className="flex items-center gap-2 p-4 border-b">
                <SidebarTrigger className="hover:bg-muted-foreground/10" />
              </header>
              <main className="p-6">{children}</main>
            </SidebarInset>
          </SidebarProvider>
        </AdminGate>
      </AuthProvider>
    </div>
  );
}
```

**Step 3: Update admin root page to redirect to /admin/users**

Replace `src/app/admin/page.tsx`:

```tsx
import { redirect } from "next/navigation";

export default function AdminPage() {
  redirect("/admin/users");
}
```

**Step 4: Verify and commit**

Run: `bun run build`

```bash
git add src/components/admin/AdminSidebar.tsx src/app/admin/layout.tsx src/app/admin/page.tsx
git commit -m "feat: independent admin sidebar with Users link"
```

---

## Task 4: Admin Users API route

**Files:**
- Create: `src/app/api/admin/users/route.ts`

**Step 1: Create the API route**

Create `src/app/api/admin/users/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";

const ADMIN_DOMAIN = "@nixtla.io";

export async function GET(request: Request) {
  try {
    // Verify admin
    const auth = await getAuthenticatedClient(request);
    if (!auth || !auth.user.email?.endsWith(ADMIN_DOMAIN)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "25")));
    const sort = searchParams.get("sort") || "created_at";
    const order = searchParams.get("order") === "asc" ? true : false; // ascending = true
    const search = searchParams.get("search") || "";

    const allowedSorts = ["email", "name", "company", "created_at"];
    const sortColumn = allowedSorts.includes(sort) ? sort : "created_at";

    const client = await createServiceClient();
    const offset = (page - 1) * limit;

    // Build query
    let query = client
      .from("users")
      .select("id, email, name, company, created_at, status", { count: "exact" });

    // Apply search filter
    if (search) {
      query = query.or(
        `email.ilike.%${search}%,name.ilike.%${search}%,company.ilike.%${search}%`
      );
    }

    // Apply sort and pagination
    query = query
      .order(sortColumn, { ascending: order })
      .range(offset, offset + limit - 1);

    const { data: users, error, count } = await query;

    if (error) throw error;

    // Fetch team rate limits for each user
    const userIds = users?.map((u) => u.id) || [];
    let usersWithTeams = users || [];

    if (userIds.length > 0) {
      const { data: userTeams } = await client
        .from("users_teams")
        .select("user, team, role, teams(id, name, rate_limit_month, rate_limit_minute)")
        .in("user", userIds);

      const teamMap = new Map<string, { teamId: string; teamName: string; rateLimitMonth: number; rateLimitMinute: number; role: string }>();
      for (const ut of userTeams || []) {
        const team = ut.teams as { id: string; name: string; rate_limit_month: number; rate_limit_minute: number } | null;
        if (team) {
          teamMap.set(ut.user, {
            teamId: team.id,
            teamName: team.name,
            rateLimitMonth: team.rate_limit_month,
            rateLimitMinute: team.rate_limit_minute,
            role: ut.role,
          });
        }
      }

      usersWithTeams = (users || []).map((u) => ({
        ...u,
        team: teamMap.get(u.id) || null,
      }));
    }

    return NextResponse.json({
      users: usersWithTeams,
      total: count || 0,
      page,
      limit,
    });
  } catch (error) {
    console.error("Admin users error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

**Step 2: Verify and commit**

Run: `bun run build`

```bash
git add src/app/api/admin/users/route.ts
git commit -m "feat: admin users API with pagination, sort, search"
```

---

## Task 5: Admin Users Page

**Files:**
- Create: `src/app/admin/users/page.tsx`
- Create: `src/components/admin/UsersTable.tsx`
- Delete: `src/app/admin/api-keys/page.tsx`
- Delete: `src/app/admin/usage/page.tsx`
- Delete: `src/app/admin/playground/page.tsx`
- Delete: `src/app/admin/pricing-billing/page.tsx`
- Delete: `src/app/admin/account/page.tsx`
- Delete: `src/app/admin/team/page.tsx`

**Step 1: Create UsersTable component**

Create `src/components/admin/UsersTable.tsx`:

```tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronUp, ChevronDown, ChevronsUpDown, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface UserRow {
  id: string;
  email: string;
  name: string | null;
  company: string | null;
  created_at: string;
  status: string | null;
  team: {
    teamId: string;
    teamName: string;
    rateLimitMonth: number;
    rateLimitMinute: number;
    role: string;
  } | null;
}

interface UsersResponse {
  users: UserRow[];
  total: number;
  page: number;
  limit: number;
}

type SortColumn = "email" | "name" | "company" | "created_at";
type SortOrder = "asc" | "desc";

interface UsersTableProps {
  onUserClick: (user: UserRow) => void;
}

export type { UserRow };

export function UsersTable({ onUserClick }: UsersTableProps) {
  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortColumn>("created_at");
  const [order, setOrder] = useState<SortOrder>("desc");
  const limit = 25;

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // Reset to page 1 on new search
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sort,
        order,
      });
      if (debouncedSearch) params.set("search", debouncedSearch);

      const res = await fetch(`/api/admin/users?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const json: UsersResponse = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  }, [page, sort, order, debouncedSearch]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSort = (column: SortColumn) => {
    if (sort === column) {
      setOrder(order === "asc" ? "desc" : "asc");
    } else {
      setSort(column);
      setOrder("asc");
    }
    setPage(1);
  };

  const totalPages = data ? Math.ceil(data.total / limit) : 0;

  const SortIcon = ({ column }: { column: SortColumn }) => {
    if (sort !== column) return <ChevronsUpDown className="h-3 w-3 opacity-30" />;
    return order === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />;
  };

  const columns: { key: SortColumn; label: string; className?: string }[] = [
    { key: "email", label: "Email", className: "w-[30%]" },
    { key: "name", label: "Name", className: "w-[25%]" },
    { key: "company", label: "Company", className: "w-[25%]" },
    { key: "created_at", label: "Created", className: "w-[20%]" },
  ];

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold">Users</h1>
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by email, name, or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30">
              {columns.map((col) => (
                <th key={col.key} className={cn("text-left px-4 py-3 font-medium", col.className)}>
                  <button
                    onClick={() => handleSort(col.key)}
                    className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                  >
                    {col.label}
                    <SortIcon column={col.key} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3">
                      <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data?.users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No users found
                </td>
              </tr>
            ) : (
              data?.users.map((user) => (
                <tr
                  key={user.id}
                  onClick={() => onUserClick(user)}
                  className="border-b hover:bg-muted-foreground/5 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs">{user.email}</td>
                  <td className="px-4 py-3">{user.name || <span className="text-muted-foreground">-</span>}</td>
                  <td className="px-4 py-3">{user.company || <span className="text-muted-foreground">-</span>}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(user.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {data?.total} users total
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
```

**Step 2: Create the Users page**

Create `src/app/admin/users/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { UsersTable, type UserRow } from "@/components/admin/UsersTable";
import { UserDetailModal } from "@/components/admin/UserDetailModal";

export default function AdminUsersPage() {
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);

  return (
    <>
      <UsersTable onUserClick={setSelectedUser} />
      <UserDetailModal
        user={selectedUser}
        open={!!selectedUser}
        onOpenChange={(open) => { if (!open) setSelectedUser(null); }}
      />
    </>
  );
}
```

**Step 3: Delete old admin sub-pages**

Delete these files (they are copies of dashboard pages, no longer needed):
- `src/app/admin/api-keys/page.tsx`
- `src/app/admin/usage/page.tsx`
- `src/app/admin/playground/page.tsx`
- `src/app/admin/pricing-billing/page.tsx`
- `src/app/admin/account/page.tsx`
- `src/app/admin/team/page.tsx`

**Step 4: Verify and commit**

Run: `bun run build`

```bash
git add -A src/app/admin/ src/components/admin/UsersTable.tsx
git commit -m "feat: admin users page with sortable, searchable table"
```

---

## Task 6: User Detail Modal + Rate Limits API

**Files:**
- Create: `src/components/admin/UserDetailModal.tsx`
- Create: `src/components/admin/RateLimitForm.tsx`
- Create: `src/app/api/admin/users/[id]/rate-limits/route.ts`

**Step 1: Create rate limits API**

Create `src/app/api/admin/users/[id]/rate-limits/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getAuthenticatedClient, createServiceClient } from "@/lib/supabase/server";

const ADMIN_DOMAIN = "@nixtla.io";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (!auth || !auth.user.email?.endsWith(ADMIN_DOMAIN)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id: userId } = await params;
    const body = await request.json();
    const { rateLimitMonth, rateLimitMinute } = body;

    if (typeof rateLimitMonth !== "number" || typeof rateLimitMinute !== "number") {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const client = await createServiceClient();

    // Get the user's team
    const { data: userTeam, error: utError } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userId)
      .limit(1)
      .single();

    if (utError || !userTeam) {
      return NextResponse.json({ error: "User team not found" }, { status: 404 });
    }

    // Update team rate limits
    const { error: updateError } = await client
      .from("teams")
      .update({
        rate_limit_month: rateLimitMonth,
        rate_limit_minute: rateLimitMinute,
      })
      .eq("id", userTeam.team);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Rate limits update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

**Step 2: Create RateLimitForm**

Create `src/components/admin/RateLimitForm.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Save, ChevronDown, ChevronUp, CalendarClock } from "lucide-react";
import type { UserRow } from "./UsersTable";

interface RateLimitFormProps {
  user: UserRow;
  onSaved?: () => void;
}

export function RateLimitForm({ user, onSaved }: RateLimitFormProps) {
  const [rateLimitMonth, setRateLimitMonth] = useState(0);
  const [rateLimitMinute, setRateLimitMinute] = useState(200);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Auto-expiry fields
  const [showAutoExpiry, setShowAutoExpiry] = useState(false);
  const [tempLimit, setTempLimit] = useState(10000);
  const [revertLimit, setRevertLimit] = useState(0);
  const [expiresAt, setExpiresAt] = useState("");
  const [savingOverride, setSavingOverride] = useState(false);

  // Active overrides
  const [activeOverrides, setActiveOverrides] = useState<Array<{
    id: string;
    temporary_limit: number;
    revert_limit: number;
    expires_at: string;
  }>>([]);

  useEffect(() => {
    setRateLimitMonth(user.team?.rateLimitMonth ?? 0);
    setRateLimitMinute(user.team?.rateLimitMinute ?? 200);
    setMessage(null);
    setShowAutoExpiry(false);
    fetchOverrides();
  }, [user.id]);

  const fetchOverrides = async () => {
    if (!user.team?.teamId) return;
    try {
      const res = await fetch(`/api/admin/users/${user.id}/rate-limits/overrides`);
      if (res.ok) {
        const data = await res.json();
        setActiveOverrides(data.overrides || []);
      }
    } catch {
      // Silently fail — not critical
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/rate-limits`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rateLimitMonth, rateLimitMinute }),
      });
      if (!res.ok) throw new Error("Failed to save");
      setMessage({ text: "Rate limits updated", type: "success" });
      onSaved?.();
    } catch {
      setMessage({ text: "Failed to save rate limits", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOverride = async () => {
    if (!expiresAt) return;
    setSavingOverride(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/rate-limits/overrides`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          temporaryLimit: tempLimit,
          revertLimit,
          expiresAt: new Date(expiresAt).toISOString(),
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      setMessage({ text: "Temporary override scheduled", type: "success" });
      setShowAutoExpiry(false);
      setRateLimitMonth(tempLimit); // UI reflects the new current limit
      fetchOverrides();
      onSaved?.();
    } catch {
      setMessage({ text: "Failed to schedule override", type: "error" });
    } finally {
      setSavingOverride(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Usage Limits</h3>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="rate-limit-month">Monthly API Calls</Label>
            <Input
              id="rate-limit-month"
              type="number"
              min={0}
              value={rateLimitMonth}
              onChange={(e) => setRateLimitMonth(parseInt(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rate-limit-minute">Requests per Minute</Label>
            <Input
              id="rate-limit-minute"
              type="number"
              min={0}
              value={rateLimitMinute}
              onChange={(e) => setRateLimitMinute(parseInt(e.target.value) || 0)}
            />
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} size="sm">
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Limits
        </Button>
      </div>

      {/* Active overrides */}
      {activeOverrides.length > 0 && (
        <div className="rounded-md border p-4 space-y-2">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <CalendarClock className="h-4 w-4" />
            Scheduled Changes
          </h4>
          {activeOverrides.map((ov) => (
            <div key={ov.id} className="text-sm text-muted-foreground">
              On <span className="font-medium text-foreground">{new Date(ov.expires_at).toLocaleDateString()}</span>
              {" "}limit will change from{" "}
              <span className="font-medium text-foreground">{ov.temporary_limit.toLocaleString()}</span>
              {" "}to{" "}
              <span className="font-medium text-foreground">{ov.revert_limit.toLocaleString()}</span>/month
            </div>
          ))}
        </div>
      )}

      {/* Auto-expiry section */}
      <div className="border-t pt-4">
        <button
          onClick={() => setShowAutoExpiry(!showAutoExpiry)}
          className="flex items-center gap-2 text-sm font-medium hover:text-foreground text-muted-foreground transition-colors cursor-pointer"
        >
          {showAutoExpiry ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          Schedule Temporary Override
        </button>

        {showAutoExpiry && (
          <div className="mt-4 space-y-4 rounded-md border p-4 bg-muted/30">
            <p className="text-sm text-muted-foreground">
              Temporarily change the monthly limit and automatically revert it on a specific date.
            </p>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="temp-limit">Temporary Limit</Label>
                <Input
                  id="temp-limit"
                  type="number"
                  min={0}
                  value={tempLimit}
                  onChange={(e) => setTempLimit(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="revert-limit">Revert To</Label>
                <Input
                  id="revert-limit"
                  type="number"
                  min={0}
                  value={revertLimit}
                  onChange={(e) => setRevertLimit(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expires-at">Until Date</Label>
                <Input
                  id="expires-at"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
            </div>

            {tempLimit > 0 && expiresAt && (
              <p className="text-sm bg-muted p-3 rounded-md">
                Set to <strong>{tempLimit.toLocaleString()}</strong> calls/month
                until <strong>{new Date(expiresAt).toLocaleDateString()}</strong>,
                then revert to <strong>{revertLimit.toLocaleString()}</strong>
              </p>
            )}

            <Button onClick={handleSaveOverride} disabled={savingOverride || !expiresAt} size="sm" variant="outline">
              {savingOverride ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CalendarClock className="mr-2 h-4 w-4" />}
              Schedule Override
            </Button>
          </div>
        )}
      </div>

      {/* Status message */}
      {message && (
        <p className={`text-sm ${message.type === "success" ? "text-green-600" : "text-red-600"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
```

**Step 3: Create UserDetailModal**

Create `src/components/admin/UserDetailModal.tsx`:

```tsx
"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { RateLimitForm } from "./RateLimitForm";
import type { UserRow } from "./UsersTable";

interface UserDetailModalProps {
  user: UserRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getInitials(name: string | null, email: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }
  return email.split("@")[0].slice(0, 2).toUpperCase();
}

export function UserDetailModal({ user, open, onOpenChange }: UserDetailModalProps) {
  if (!user) return null;

  const initials = getInitials(user.name, user.email);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[90vw] sm:max-w-[90vw] max-h-[90vh] overflow-hidden p-0">
        <DialogTitle className="sr-only">User Details: {user.email}</DialogTitle>
        <div className="flex h-[80vh]">
          {/* Left panel: user info + sub-nav */}
          <div className="w-56 shrink-0 border-r bg-muted/30 p-6 flex flex-col gap-6">
            {/* User info */}
            <div className="flex flex-col items-center text-center gap-3">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="bg-muted-foreground/20 text-foreground text-lg font-medium">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-1">
                {user.name && (
                  <p className="font-medium text-sm">{user.name}</p>
                )}
                <p className="text-xs text-muted-foreground break-all">{user.email}</p>
                {user.company && (
                  <p className="text-xs text-muted-foreground">{user.company}</p>
                )}
              </div>
            </div>

            {/* Sub-nav */}
            <nav className="space-y-1">
              <button
                className={cn(
                  "flex items-center gap-2 w-full rounded-md px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                  "bg-foreground text-background"
                )}
              >
                <Settings className="h-4 w-4" />
                Usage Limits
              </button>
            </nav>
          </div>

          {/* Right panel: content */}
          <div className="flex-1 overflow-y-auto p-8">
            <RateLimitForm user={user} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

**Step 4: Verify and commit**

Run: `bun run build`

```bash
git add src/components/admin/UserDetailModal.tsx src/components/admin/RateLimitForm.tsx src/app/api/admin/users/\[id\]/rate-limits/route.ts
git commit -m "feat: user detail modal with rate limit editing"
```

---

## Task 7: Rate Limit Overrides (DB + API + Cron)

**Files:**
- Create: `src/app/api/admin/users/[id]/rate-limits/overrides/route.ts`
- Create: `src/app/api/cron/rate-limit-revert/route.ts`
- Modify: `vercel.json` (add cron)
- Run: Supabase migration for `rate_limit_overrides` table

**Step 1: Create Supabase migration**

Apply the migration using the Supabase MCP tool to create the `rate_limit_overrides` table.

SQL:
```sql
CREATE TABLE IF NOT EXISTS rate_limit_overrides (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  temporary_limit integer NOT NULL,
  revert_limit integer NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now(),
  created_by text,
  applied boolean DEFAULT false
);

CREATE INDEX idx_rate_limit_overrides_pending
  ON rate_limit_overrides (expires_at)
  WHERE applied = false;
```

**Step 2: Create overrides API**

Create `src/app/api/admin/users/[id]/rate-limits/overrides/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getAuthenticatedClient, createServiceClient } from "@/lib/supabase/server";

const ADMIN_DOMAIN = "@nixtla.io";

// GET: Fetch active (non-applied) overrides for a user's team
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (!auth || !auth.user.email?.endsWith(ADMIN_DOMAIN)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id: userId } = await params;
    const client = await createServiceClient();

    const { data: userTeam } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userId)
      .limit(1)
      .single();

    if (!userTeam) {
      return NextResponse.json({ overrides: [] });
    }

    const { data: overrides } = await client
      .from("rate_limit_overrides")
      .select("id, temporary_limit, revert_limit, expires_at")
      .eq("team_id", userTeam.team)
      .eq("applied", false)
      .order("expires_at", { ascending: true });

    return NextResponse.json({ overrides: overrides || [] });
  } catch (error) {
    console.error("Fetch overrides error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create a new override (and immediately apply the temporary limit)
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (!auth || !auth.user.email?.endsWith(ADMIN_DOMAIN)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id: userId } = await params;
    const body = await request.json();
    const { temporaryLimit, revertLimit, expiresAt } = body;

    if (typeof temporaryLimit !== "number" || typeof revertLimit !== "number" || !expiresAt) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const client = await createServiceClient();

    // Get user's team
    const { data: userTeam } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userId)
      .limit(1)
      .single();

    if (!userTeam) {
      return NextResponse.json({ error: "User team not found" }, { status: 404 });
    }

    // 1. Insert override record
    const { error: insertError } = await client
      .from("rate_limit_overrides")
      .insert({
        team_id: userTeam.team,
        temporary_limit: temporaryLimit,
        revert_limit: revertLimit,
        expires_at: expiresAt,
        created_by: auth.user.email,
      });

    if (insertError) throw insertError;

    // 2. Immediately apply the temporary limit
    const { error: updateError } = await client
      .from("teams")
      .update({ rate_limit_month: temporaryLimit })
      .eq("id", userTeam.team);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Create override error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

**Step 3: Create Vercel Cron route**

Create `src/app/api/cron/rate-limit-revert/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const client = await createServiceClient();

    // Find all expired, non-applied overrides
    const { data: overrides, error: fetchError } = await client
      .from("rate_limit_overrides")
      .select("id, team_id, revert_limit")
      .eq("applied", false)
      .lte("expires_at", new Date().toISOString());

    if (fetchError) throw fetchError;

    if (!overrides || overrides.length === 0) {
      return NextResponse.json({ message: "No overrides to process", processed: 0 });
    }

    let processed = 0;

    for (const override of overrides) {
      // Update team's rate limit
      const { error: updateError } = await client
        .from("teams")
        .update({ rate_limit_month: override.revert_limit })
        .eq("id", override.team_id);

      if (updateError) {
        console.error(`Failed to revert team ${override.team_id}:`, updateError);
        continue;
      }

      // Mark override as applied
      await client
        .from("rate_limit_overrides")
        .update({ applied: true })
        .eq("id", override.id);

      processed++;
    }

    return NextResponse.json({ message: `Processed ${processed} overrides`, processed });
  } catch (error) {
    console.error("Cron rate-limit-revert error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

**Step 4: Update vercel.json**

Add crons to existing `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/rate-limit-revert",
      "schedule": "0 0 * * *"
    }
  ],
  "rewrites": [
    {
      "source": "/docs",
      "destination": "https://nixtla-enterprise.mintlify.dev/docs/introduction/introduction"
    },
    {
      "source": "/docs/:match*",
      "destination": "https://nixtla-enterprise.mintlify.dev/docs/:match*"
    }
  ]
}
```

**Step 5: Verify and commit**

Run: `bun run build`

```bash
git add src/app/api/admin/users/\[id\]/rate-limits/overrides/route.ts src/app/api/cron/rate-limit-revert/route.ts vercel.json
git commit -m "feat: auto-expiring rate limit overrides with Vercel cron"
```

---

## Summary of all tasks

| Task | Description | Files |
|------|-------------|-------|
| 1 | Nav hover color + wider sidebar | DashboardSidebar.tsx, sidebar.jsx |
| 2 | Login redirect for admin | LoginForm.tsx |
| 3 | AdminSidebar + layout | AdminSidebar.tsx, layout.tsx, page.tsx |
| 4 | Admin users API | api/admin/users/route.ts |
| 5 | Users table page | admin/users/page.tsx, UsersTable.tsx |
| 6 | User modal + rate limit form | UserDetailModal.tsx, RateLimitForm.tsx, rate-limits API |
| 7 | Auto-expiring overrides + cron | overrides API, cron route, DB migration, vercel.json |
