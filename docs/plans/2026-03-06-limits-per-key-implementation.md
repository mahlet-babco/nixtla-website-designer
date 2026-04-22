# Per-Key Limits Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Allow dashboard users to set `rate_limit_month` and `rate_limit_minute` per API key (capped at team limits), edit key name/limits, and confirm deletion by typing "delete".

**Architecture:** The `keys` table already has `rate_limit_month` and `rate_limit_minute` columns. We add a new PATCH `/api/keys/[id]` route, update the POST route to accept limits, update the data layer to expose limits and an `updateKey` function, rework `DeleteKeyDialog` with "type delete" confirmation, add a new `EditKeyDialog`, update `CreateKeyDialog` with limit inputs, and show limits in the key list.

**Tech Stack:** Next.js App Router, TypeScript, Supabase, Radix Dialog/AlertDialog, Vitest, React Testing Library

---

### Task 1: Add `validateKeyLimits` to validation module

**Files:**
- Modify: `src/lib/validation.ts`
- Test: `src/__tests__/api/keys.test.ts` (used later)

**Step 1: Add the `validateKeyLimits` function**

Add this function to `src/lib/validation.ts` after the existing `validateRateLimits` function:

```typescript
/**
 * Validate and clamp per-key rate limits against team limits.
 * Returns the clamped values or an error string.
 */
export function validateKeyLimits(
  rateLimitMonth: unknown,
  rateLimitMinute: unknown,
  teamLimitMonth: number,
  teamLimitMinute: number
): { rateLimitMonth: number; rateLimitMinute: number } | string {
  // Default to team limits if not provided
  const month = rateLimitMonth ?? teamLimitMonth;
  const minute = rateLimitMinute ?? teamLimitMinute;

  if (typeof month !== "number" || !Number.isInteger(month) || month < 0) {
    return "rateLimitMonth must be a non-negative integer";
  }
  if (typeof minute !== "number" || !Number.isInteger(minute) || minute < 0) {
    return "rateLimitMinute must be a non-negative integer";
  }

  return {
    rateLimitMonth: Math.min(month, teamLimitMonth),
    rateLimitMinute: Math.min(minute, teamLimitMinute),
  };
}
```

**Step 2: Commit**

```bash
git add src/lib/validation.ts
git commit -m "feat: add validateKeyLimits helper for per-key limit validation"
```

---

### Task 2: Update POST `/api/keys` route to accept limits

**Files:**
- Modify: `src/app/api/keys/route.ts`
- Modify: `src/__tests__/api/keys.test.ts`

**Step 1: Update the route**

Replace the entire `src/app/api/keys/route.ts` with:

```typescript
import { NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/lib/supabase/server";
import { getUserIdByEmail } from "@/lib/supabase/queries";
import { validateKeyLimits } from "@/lib/validation";

function generateApiKey(): string {
  const bytes = new Uint8Array(40);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `nixak-${hex}`;
}

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedClient(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { user: authUser, client } = auth;
    const body = await request.json();
    const { teamId, name, rateLimitMonth, rateLimitMinute } = body;

    if (!teamId) {
      return NextResponse.json(
        { error: "teamId is required" },
        { status: 400 }
      );
    }

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 }
      );
    }

    // Authorization: verify user belongs to team
    const userId = await getUserIdByEmail(client, authUser.email!);
    if (!userId) {
      return NextResponse.json({ error: "User not found" }, { status: 403 });
    }

    const { data: membership, error: membershipError } = await client
      .from("users_teams")
      .select("user")
      .eq("user", userId)
      .eq("team", teamId)
      .single();

    if (membershipError || !membership) {
      return NextResponse.json(
        { error: "You do not have access to this team" },
        { status: 403 }
      );
    }

    // Fetch team limits for clamping
    const { data: teamData, error: teamError } = await client
      .from("teams")
      .select("rate_limit_month, rate_limit_minute")
      .eq("id", teamId)
      .single();

    if (teamError || !teamData) {
      return NextResponse.json(
        { error: "Team not found" },
        { status: 404 }
      );
    }

    const teamLimitMonth = teamData.rate_limit_month ?? 0;
    const teamLimitMinute = teamData.rate_limit_minute ?? 0;

    // Validate and clamp key limits
    const limitsResult = validateKeyLimits(
      rateLimitMonth,
      rateLimitMinute,
      teamLimitMonth,
      teamLimitMinute
    );

    if (typeof limitsResult === "string") {
      return NextResponse.json({ error: limitsResult }, { status: 400 });
    }

    const value = generateApiKey();

    const { data, error } = await client
      .from("keys")
      .insert({
        value,
        name: name.trim(),
        team: teamId,
        status: "active",
        rate_limit_month: limitsResult.rateLimitMonth,
        rate_limit_minute: limitsResult.rateLimitMinute,
      } as never)
      .select("id, name, value, status, rate_limit_month, rate_limit_minute")
      .single() as {
        data: {
          id: string;
          name: string | null;
          value: string;
          status: string;
          rate_limit_month: number;
          rate_limit_minute: number;
        } | null;
        error: unknown;
      };

    if (error) throw error;

    return NextResponse.json({
      id: data!.id,
      name: data!.name,
      value: data!.value,
      status: data!.status,
      rate_limit_month: data!.rate_limit_month,
      rate_limit_minute: data!.rate_limit_minute,
    });
  } catch (error) {
    console.error("Key creation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
```

**Step 2: Update existing tests for POST `/api/keys`**

The existing tests should still pass. Add a mock for the `teams` table query in the test file's `mockFrom` function and add the `validateKeyLimits` mock. Then add new test cases for limit clamping.

Add to `mockFrom` in `src/__tests__/api/keys.test.ts`:

```typescript
// Add team select chain mock
const mockTeamSelectSingle = vi.fn();
const mockTeamSelectEq = vi.fn(() => ({ single: mockTeamSelectSingle }));
const mockTeamSelect = vi.fn(() => ({ eq: mockTeamSelectEq }));
```

Update `mockFrom` to handle `"teams"`:
```typescript
if (table === "teams") {
  return { select: mockTeamSelect };
}
```

In `setupAuthenticatedMembership`, add default team limits:
```typescript
mockTeamSelectSingle.mockResolvedValue({
  data: { rate_limit_month: 10000, rate_limit_minute: 200 },
  error: null,
});
```

Add new test cases:
- "creates a key with custom limits clamped to team limits"
- "creates a key with default team limits when limits not provided"
- "returns 400 for invalid limit values"

**Step 3: Run tests**

```bash
bunx vitest run src/__tests__/api/keys.test.ts
```

**Step 4: Commit**

```bash
git add src/app/api/keys/route.ts src/__tests__/api/keys.test.ts
git commit -m "feat: POST /api/keys accepts rateLimitMonth and rateLimitMinute"
```

---

### Task 3: Add PATCH `/api/keys/[id]` route

**Files:**
- Modify: `src/app/api/keys/[id]/route.ts`
- Modify: `src/__tests__/api/keys.test.ts`

**Step 1: Add PATCH handler to `src/app/api/keys/[id]/route.ts`**

Add this export after the existing DELETE function:

```typescript
import { validateKeyLimits } from "@/lib/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Key ID is required" },
        { status: 400 }
      );
    }

    const auth = await getAuthenticatedClient(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { user: authUser, client } = auth;

    // Fetch the key to find its team
    const { data: key, error: keyError } = await client
      .from("keys")
      .select("id, team, rate_limit_month, rate_limit_minute")
      .eq("id", id)
      .single() as { data: { id: string; team: string; rate_limit_month: number; rate_limit_minute: number } | null; error: unknown };

    if (keyError || !key) {
      return NextResponse.json({ error: "Key not found" }, { status: 404 });
    }

    // Authorization
    const userId = await getUserIdByEmail(client, authUser.email!);
    if (!userId) {
      return NextResponse.json({ error: "User not found" }, { status: 403 });
    }

    const { data: membership, error: membershipError } = await client
      .from("users_teams")
      .select("user")
      .eq("user", userId)
      .eq("team", key.team)
      .single();

    if (membershipError || !membership) {
      return NextResponse.json(
        { error: "You do not have access to this key" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, rateLimitMonth, rateLimitMinute } = body;

    // Build update object
    const updates: Record<string, unknown> = {};

    // Validate name if provided
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return NextResponse.json(
          { error: "name must be a non-empty string" },
          { status: 400 }
        );
      }
      updates.name = name.trim();
    }

    // Validate and clamp limits if either is provided
    if (rateLimitMonth !== undefined || rateLimitMinute !== undefined) {
      // Fetch team limits
      const { data: teamData, error: teamError } = await client
        .from("teams")
        .select("rate_limit_month, rate_limit_minute")
        .eq("id", key.team)
        .single();

      if (teamError || !teamData) {
        return NextResponse.json(
          { error: "Team not found" },
          { status: 404 }
        );
      }

      const limitsResult = validateKeyLimits(
        rateLimitMonth ?? key.rate_limit_month,
        rateLimitMinute ?? key.rate_limit_minute,
        teamData.rate_limit_month ?? 0,
        teamData.rate_limit_minute ?? 0
      );

      if (typeof limitsResult === "string") {
        return NextResponse.json({ error: limitsResult }, { status: 400 });
      }

      updates.rate_limit_month = limitsResult.rateLimitMonth;
      updates.rate_limit_minute = limitsResult.rateLimitMinute;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    const { data: updated, error } = await client
      .from("keys")
      .update(updates as never)
      .eq("id", id)
      .select("id, name, rate_limit_month, rate_limit_minute")
      .single() as {
        data: { id: string; name: string | null; rate_limit_month: number; rate_limit_minute: number } | null;
        error: unknown;
      };

    if (error) throw error;

    if (!updated) {
      return NextResponse.json({ error: "Key not found" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Key update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
```

**Important:** Also add the `validateKeyLimits` import at the top of the file (alongside existing imports).

**Step 2: Add PATCH tests**

Add a new `describe("PATCH /api/keys/[id]")` block in `src/__tests__/api/keys.test.ts` with tests:
- "returns 401 when not authenticated"
- "returns 404 when key does not exist"
- "returns 403 when user does not belong to the key's team"
- "updates key name only"
- "updates key limits clamped to team limits"
- "updates both name and limits"
- "returns 400 when no valid fields provided"
- "returns 400 for invalid limit values"
- "returns 500 on database error"

**Step 3: Run tests**

```bash
bunx vitest run src/__tests__/api/keys.test.ts
```

**Step 4: Commit**

```bash
git add src/app/api/keys/[id]/route.ts src/__tests__/api/keys.test.ts
git commit -m "feat: add PATCH /api/keys/[id] for updating key name and limits"
```

---

### Task 4: Update data layer (hook + context)

**Files:**
- Modify: `src/hooks/use-dashboard-data.ts`
- Modify: `src/contexts/dashboard-data-context.tsx`

**Step 1: Update `ApiKey` interface in `src/hooks/use-dashboard-data.ts`**

Add two fields to the `ApiKey` interface:

```typescript
interface ApiKey {
  id: string;
  name: string | null;
  value: string;
  status: string;
  created_at: string;
  rate_limit_month: number;
  rate_limit_minute: number;
}
```

**Step 2: Update `useApiKeys` SELECT query**

Change the select from:
```typescript
.select("id, name, value, status, created_at")
```
to:
```typescript
.select("id, name, value, status, created_at, rate_limit_month, rate_limit_minute")
```

**Step 3: Update `createKey` function signature and body**

Change the signature to accept limits:

```typescript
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
```

Update the fetch body:
```typescript
body: JSON.stringify({
  teamId,
  name,
  ...(rateLimitMonth !== undefined && { rateLimitMonth }),
  ...(rateLimitMinute !== undefined && { rateLimitMinute }),
}),
```

**Step 4: Add `updateKey` function**

Add after `createKey`:

```typescript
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
```

**Step 5: Update hook return value**

```typescript
return { keys, loading, error, createKey, updateKey, deleteKey, refetch: () => fetchKeys(false) };
```

**Step 6: Update context types and provider in `src/contexts/dashboard-data-context.tsx`**

Update the `ApiKey` interface to match the hook's interface (add `rate_limit_month` and `rate_limit_minute`).

Update `DashboardDataContextValue` to add:

```typescript
createKey: (name: string, rateLimitMonth?: number, rateLimitMinute?: number) => Promise<{
  id: string;
  name: string | null;
  value: string;
  status: string;
  rate_limit_month: number;
  rate_limit_minute: number;
} | null>;
updateKey: (keyId: string, updates: {
  name?: string;
  rateLimitMonth?: number;
  rateLimitMinute?: number;
}) => Promise<void>;
deleteKey: (keyId: string) => Promise<void>;
```

Add `updateKey` to the destructured values from `useApiKeys` and pass it through the provider value.

**Step 7: Commit**

```bash
git add src/hooks/use-dashboard-data.ts src/contexts/dashboard-data-context.tsx
git commit -m "feat: expose per-key limits and updateKey in data layer"
```

---

### Task 5: Update `CreateKeyDialog` with limit inputs

**Files:**
- Modify: `src/components/dashboard/CreateKeyDialog.tsx`

**Step 1: Update props and add limit state**

Update props interface:
```typescript
interface CreateKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateKey: (name: string, rateLimitMonth?: number, rateLimitMinute?: number) => Promise<string | null>;
  teamLimitMonth?: number;
  teamLimitMinute?: number;
}
```

Add state for limits:
```typescript
const [limitMonth, setLimitMonth] = useState<string>("");
const [limitMinute, setLimitMinute] = useState<string>("");
```

Reset them in the `useEffect` alongside other state resets.

**Step 2: Update `handleCreate` to pass limits**

```typescript
const handleCreate = async () => {
  const trimmed = name.trim();
  if (!trimmed) {
    setNameError("Please enter a name for this key.");
    return;
  }
  setNameError(null);
  setPhase("loading");
  try {
    const monthVal = limitMonth ? parseInt(limitMonth, 10) : undefined;
    const minuteVal = limitMinute ? parseInt(limitMinute, 10) : undefined;
    const result = await onCreateKey(trimmed, monthVal, minuteVal);
    if (result) {
      setKeyValue(result);
      setPhase("done");
    } else {
      setPhase("form");
      setNameError("Failed to create key. Please try again.");
    }
  } catch (err) {
    setPhase("form");
    setNameError(err instanceof Error ? err.message : "Failed to create key. Please try again.");
  }
};
```

**Step 3: Add limit inputs to the form phase**

After the name Input and error, add:

```tsx
<div className="space-y-2">
  <label className="text-sm font-medium">Monthly request limit</label>
  <Input
    type="number"
    value={limitMonth}
    onChange={(e) => setLimitMonth(e.target.value)}
    placeholder={teamLimitMonth ? `${teamLimitMonth.toLocaleString()} (team limit)` : "Team limit"}
    min={0}
    max={teamLimitMonth}
    className="bg-background border-border focus:bg-sidebar focus:border-primary"
  />
  <p className="text-xs text-muted-foreground">
    Max: {teamLimitMonth?.toLocaleString() ?? "N/A"}. Leave blank to use team limit.
  </p>
</div>

<div className="space-y-2">
  <label className="text-sm font-medium">Requests per minute</label>
  <Input
    type="number"
    value={limitMinute}
    onChange={(e) => setLimitMinute(e.target.value)}
    placeholder={teamLimitMinute ? `${teamLimitMinute.toLocaleString()} (team limit)` : "Team limit"}
    min={0}
    max={teamLimitMinute}
    className="bg-background border-border focus:bg-sidebar focus:border-primary"
  />
  <p className="text-xs text-muted-foreground">
    Max: {teamLimitMinute?.toLocaleString() ?? "N/A"}. Leave blank to use team limit.
  </p>
</div>
```

**Step 4: Commit**

```bash
git add src/components/dashboard/CreateKeyDialog.tsx
git commit -m "feat: add limit inputs to CreateKeyDialog"
```

---

### Task 6: Create `EditKeyDialog` component

**Files:**
- Create: `src/components/dashboard/EditKeyDialog.tsx`

**Step 1: Create the component**

```tsx
"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";

interface EditKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updates: {
    name?: string;
    rateLimitMonth?: number;
    rateLimitMinute?: number;
  }) => Promise<void>;
  keyData: {
    id: string;
    name: string | null;
    rate_limit_month: number;
    rate_limit_minute: number;
  };
  teamLimitMonth?: number;
  teamLimitMinute?: number;
}

export function EditKeyDialog({
  open,
  onOpenChange,
  onSave,
  keyData,
  teamLimitMonth,
  teamLimitMinute,
}: EditKeyDialogProps) {
  const [name, setName] = useState(keyData.name ?? "");
  const [limitMonth, setLimitMonth] = useState(String(keyData.rate_limit_month));
  const [limitMinute, setLimitMinute] = useState(String(keyData.rate_limit_minute));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when dialog opens or keyData changes
  useEffect(() => {
    if (open) {
      setName(keyData.name ?? "");
      setLimitMonth(String(keyData.rate_limit_month));
      setLimitMinute(String(keyData.rate_limit_minute));
      setError(null);
      setSaving(false);
    }
  }, [open, keyData]);

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Name is required.");
      return;
    }

    const monthVal = parseInt(limitMonth, 10);
    const minuteVal = parseInt(limitMinute, 10);

    if (isNaN(monthVal) || monthVal < 0) {
      setError("Monthly limit must be a non-negative number.");
      return;
    }
    if (isNaN(minuteVal) || minuteVal < 0) {
      setError("Per-minute limit must be a non-negative number.");
      return;
    }

    setError(null);
    setSaving(true);

    try {
      await onSave({
        name: trimmedName,
        rateLimitMonth: monthVal,
        rateLimitMinute: minuteVal,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update key.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          {/* @ts-expect-error - asChild is supported by Radix DialogTitle but not typed in JSX wrapper */}
          <DialogTitle asChild>
            <h3 className="text-base leading-none font-semibold">Edit API Key</h3>
          </DialogTitle>
          <DialogDescription>
            Update the name and rate limits for this API key.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <Input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Production, Development, Testing…"
              className="bg-background border-border focus:bg-sidebar focus:border-primary"
              disabled={saving}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Monthly request limit</label>
            <Input
              type="number"
              value={limitMonth}
              onChange={(e) => {
                setLimitMonth(e.target.value);
                if (error) setError(null);
              }}
              min={0}
              max={teamLimitMonth}
              className="bg-background border-border focus:bg-sidebar focus:border-primary"
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">
              Max: {teamLimitMonth?.toLocaleString() ?? "N/A"}
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Requests per minute</label>
            <Input
              type="number"
              value={limitMinute}
              onChange={(e) => {
                setLimitMinute(e.target.value);
                if (error) setError(null);
              }}
              min={0}
              max={teamLimitMinute}
              className="bg-background border-border focus:bg-sidebar focus:border-primary"
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">
              Max: {teamLimitMinute?.toLocaleString() ?? "N/A"}
            </p>
          </div>

          {error && (
            <p className="text-xs text-error">{error}</p>
          )}

          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

**Step 2: Commit**

```bash
git add src/components/dashboard/EditKeyDialog.tsx
git commit -m "feat: create EditKeyDialog component"
```

---

### Task 7: Rework `DeleteKeyDialog` with "type delete" confirmation

**Files:**
- Modify: `src/components/dashboard/DeleteKeyDialog.tsx`

**Step 1: Replace the component**

Replace the entire file with:

```tsx
"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, AlertTriangle } from "lucide-react";

interface DeleteKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
  keyId: string;
}

export function DeleteKeyDialog({
  open,
  onOpenChange,
  onConfirm,
  keyId,
}: DeleteKeyDialogProps) {
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);

  // Reset when dialog opens
  useEffect(() => {
    if (open) {
      setConfirmation("");
      setLoading(false);
    }
  }, [open]);

  const isConfirmed = confirmation.toLowerCase() === "delete";

  const handleConfirm = async () => {
    if (!isConfirmed) return;
    setLoading(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // Error handling is done by the parent
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!loading}>
        <DialogHeader>
          {/* @ts-expect-error - asChild is supported by Radix DialogTitle but not typed in JSX wrapper */}
          <DialogTitle asChild>
            <h3 className="text-base leading-none font-semibold">Deactivate API Key</h3>
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-start gap-2 border border-destructive/40 bg-destructive/5 px-3 py-2.5">
            <AlertTriangle className="size-4 shrink-0 text-destructive mt-0.5" />
            <p className="text-sm text-foreground">
              The key ending in &ldquo;...{keyId.slice(-6)}&rdquo; will be permanently
              deactivated. Any applications using this key will lose access immediately.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Type <span className="font-mono font-bold">delete</span> to confirm
            </label>
            <Input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="delete"
              className="bg-background border-border focus:bg-sidebar focus:border-primary"
              disabled={loading}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && isConfirmed) handleConfirm();
              }}
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirm}
              disabled={!isConfirmed || loading}
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deactivating...
                </>
              ) : (
                "Deactivate Key"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

**Step 2: Commit**

```bash
git add src/components/dashboard/DeleteKeyDialog.tsx
git commit -m "feat: rework DeleteKeyDialog with type-delete confirmation"
```

---

### Task 8: Update API Keys page

**Files:**
- Modify: `src/app/dashboard/api-keys/page.tsx`

**Step 1: Update the page**

Key changes:
- Import `EditKeyDialog` and `Pencil` icon
- Add state for `editDialogOpen` and `keyToEdit`
- Update `handleCreateKey` to accept and forward limits
- Add `handleEditKey` and `handleUpdateKey` functions
- Show limits in each key row (formatted as "X/mo · Y/min")
- Add Edit button (Pencil icon) next to Delete button
- Pass `teamLimitMonth` and `teamLimitMinute` to `CreateKeyDialog` and `EditKeyDialog`

Replace the file with:

```tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Key, Plus, Trash2, Pencil } from "lucide-react";
import { useDashboardData } from "@/contexts/dashboard-data-context";
import { CreateKeyDialog } from "@/components/dashboard/CreateKeyDialog";
import { EditKeyDialog } from "@/components/dashboard/EditKeyDialog";
import { DeleteKeyDialog } from "@/components/dashboard/DeleteKeyDialog";
import { track } from "@/lib/analytics";

function truncateKey(value: string): string {
  if (value.length <= 16) return value;
  return `${value.slice(0, 10)}...${value.slice(-6)}`;
}

function formatLimit(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

export default function ApiKeysPage() {
  const { team, teamLoading, keys, keysLoading, createKey, updateKey, deleteKey } = useDashboardData();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [keyToEdit, setKeyToEdit] = useState<{
    id: string;
    name: string | null;
    rate_limit_month: number;
    rate_limit_minute: number;
  } | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [keyToDelete, setKeyToDelete] = useState<{ id: string; value: string } | null>(null);

  const loading = teamLoading || keysLoading;

  const handleCreateKey = async (
    name: string,
    rateLimitMonth?: number,
    rateLimitMinute?: number
  ): Promise<string | null> => {
    try {
      const result = await createKey(name, rateLimitMonth, rateLimitMinute);
      if (result) {
        track({ event: "key_created", properties: { team_id: team?.id } });
        return result.value;
      }
      return null;
    } catch (err) {
      throw err instanceof Error ? err : new Error("Failed to create key");
    }
  };

  const handleEditKey = (key: {
    id: string;
    name: string | null;
    rate_limit_month: number;
    rate_limit_minute: number;
  }) => {
    setKeyToEdit(key);
    setEditDialogOpen(true);
  };

  const handleUpdateKey = async (updates: {
    name?: string;
    rateLimitMonth?: number;
    rateLimitMinute?: number;
  }) => {
    if (!keyToEdit) return;
    await updateKey(keyToEdit.id, updates);
    track({ event: "key_updated", properties: { team_id: team?.id } });
  };

  const handleDeleteKey = (key: { id: string; value: string }) => {
    setKeyToDelete(key);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!keyToDelete) return;
    await deleteKey(keyToDelete.id);
    track({ event: "key_deleted", properties: { team_id: team?.id } });
    setKeyToDelete(null);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">API Keys</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your API keys for accessing Nixtla services.
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} disabled={loading} className="self-start sm:self-auto">
          <Plus className="size-4" />
          Create Key
        </Button>
      </div>

      {/* Keys list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-14" />
              </div>
              <Skeleton className="h-8 w-8" />
            </div>
          ))}
        </div>
      ) : keys.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <Key className="size-10 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No API keys yet</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Create your first API key to get started with Nixtla.
          </p>
          <Button onClick={() => setCreateDialogOpen(true)}>
            <Plus className="size-4" />
            Create your first API key
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Keys are shown in truncated form for security.
          </p>
          {keys.map((key) => (
            <div
              key={key.id}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex flex-col min-w-0">
                  {key.name && (
                    <span className="text-sm font-medium truncate">{key.name}</span>
                  )}
                  <code className="text-xs font-mono text-muted-foreground truncate">
                    {truncateKey(key.value)}
                  </code>
                  <span className="text-xs text-muted-foreground mt-0.5">
                    {formatLimit(key.rate_limit_month)}/mo · {formatLimit(key.rate_limit_minute)}/min
                  </span>
                </div>
                <Badge variant="secondary" className="text-xs shrink-0">
                  Active
                </Badge>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="group"
                  onClick={() => handleEditKey(key)}
                  aria-label={`Edit key ${key.name ?? truncateKey(key.value)}`}
                >
                  <Pencil className="size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="group"
                  onClick={() => handleDeleteKey(key)}
                  aria-label={`Delete key ${key.name ?? truncateKey(key.value)}`}
                >
                  <Trash2 className="size-4 text-muted-foreground group-hover:text-destructive transition-colors" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Key Dialog */}
      <CreateKeyDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreateKey={handleCreateKey}
        teamLimitMonth={team?.rate_limit_month}
        teamLimitMinute={team?.rate_limit_minute}
      />

      {/* Edit Key Dialog */}
      {keyToEdit && (
        <EditKeyDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onSave={handleUpdateKey}
          keyData={keyToEdit}
          teamLimitMonth={team?.rate_limit_month}
          teamLimitMinute={team?.rate_limit_minute}
        />
      )}

      {/* Delete Key Dialog */}
      {keyToDelete && (
        <DeleteKeyDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          onConfirm={confirmDelete}
          keyId={keyToDelete.id}
        />
      )}
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add src/app/dashboard/api-keys/page.tsx
git commit -m "feat: show per-key limits, add edit button, wire up dialogs"
```

---

### Task 9: Update component tests

**Files:**
- Modify: `src/__tests__/components/dashboard/api-keys-page.test.tsx`

**Step 1: Update mock data**

Add `rate_limit_month` and `rate_limit_minute` to `mockKeys`:

```typescript
const mockKeys = [
  {
    id: "key-1",
    name: "Production",
    value: "nixak-abc123def456ghi789jkl012mno345pqr678stu901vwx234yz",
    status: "active",
    created_at: "2026-01-15T10:00:00Z",
    rate_limit_month: 5000,
    rate_limit_minute: 100,
  },
  {
    id: "key-2",
    name: "Development",
    value: "nixak-zzz999yyy888xxx777www666vvv555uuu444ttt333sss222rr",
    status: "active",
    created_at: "2026-02-10T10:00:00Z",
    rate_limit_month: 10000,
    rate_limit_minute: 200,
  },
];
```

Add `mockUpdateKey` to mock functions and context mock. Add `updateKey` to mock context return.

Add `team` with rate limits to `mockTeam`:
```typescript
const mockTeam = { id: "team-1", name: "Nixtla Team", rate_limit_month: 10000, rate_limit_minute: 200 };
```

**Step 2: Add new tests**

- "shows rate limits for each key"
- "shows edit button for each key"
- "renders both edit and delete buttons for each key"

**Step 3: Run tests**

```bash
bunx vitest run src/__tests__/components/dashboard/api-keys-page.test.tsx
```

**Step 4: Commit**

```bash
git add src/__tests__/components/dashboard/api-keys-page.test.tsx
git commit -m "test: update api keys page tests for per-key limits"
```

---

### Task 10: Run full test suite, fix any issues, final commit

**Step 1: Run all related tests**

```bash
bunx vitest run src/__tests__/api/keys.test.ts src/__tests__/components/dashboard/api-keys-page.test.tsx
```

**Step 2: Fix any failures**

Iterate until all tests pass.

**Step 3: Run build check**

```bash
bun run build
```

Fix any TypeScript or build errors.

**Step 4: Final commit if any fixes were needed**

```bash
git add -A
git commit -m "fix: resolve build and test issues for per-key limits"
```
