# Per-Key Limits — Design

**Date:** 2026-03-06
**Status:** Approved

## Goal

Allow dashboard users to set `rate_limit_month` and `rate_limit_minute` on individual API keys, capped at the team-level limits. Also improve the delete flow with a "type delete" confirmation.

## Database

The `keys` table already has the required columns:

```sql
rate_limit_minute integer NOT NULL DEFAULT 2000,
rate_limit_month  integer NOT NULL DEFAULT 100000,
```

No migration needed.

## Changes

### 1. Data Layer (`src/hooks/use-dashboard-data.ts`)

- **`ApiKey` interface** — add `rate_limit_month` and `rate_limit_minute` fields.
- **`useApiKeys` SELECT** — include `rate_limit_month, rate_limit_minute`.
- **`createKey()`** — accept and forward `rateLimitMonth` and `rateLimitMinute` to POST `/api/keys`.
- **New `updateKey()`** — call PATCH `/api/keys/[id]` with `name`, `rateLimitMonth`, `rateLimitMinute`.

### 2. API Routes

**POST `/api/keys` (update):**
- Accept optional `rateLimitMonth` and `rateLimitMinute` in body.
- Fetch team limits; clamp submitted values to `min(value, team_limit)`.
- If not provided, default to team limits.

**PATCH `/api/keys/[id]` (new):**
- Accept `name`, `rateLimitMonth`, `rateLimitMinute`.
- Auth: same pattern as DELETE (verify user belongs to key's team).
- Validate: each limit is integer in `[0, team_limit]`.
- Rate-limited via `keysApiLimiter` (30 req/min).

### 3. UI Components

**`CreateKeyDialog` (update):**
- Add two number inputs below name: "Monthly request limit" and "Requests per minute".
- Placeholders show team limit values.
- Helper text: "Max: {team_limit}".
- If left blank or exceeds team limit, server clamps to team limit.

**`EditKeyDialog` (new):**
- Dialog (not AlertDialog) with:
  - Name input (pre-filled).
  - Monthly limit input (pre-filled, max = team limit).
  - Per-minute limit input (pre-filled, max = team limit).
  - Save button with loading state.
- Opened via Pencil icon button on each key row.

**`DeleteKeyDialog` (rework):**
- Replace simple AlertDialog with Dialog containing:
  - Warning text about permanent deactivation.
  - Input: "Type **delete** to confirm".
  - Delete button disabled until input === "delete".
  - Loading state on confirm.

**API Keys page (update):**
- Each key row shows limits: e.g. "1,000/mo · 200/min".
- Two action buttons: Edit (Pencil) + Delete (Trash).

### 4. Validation

- Server: reuse `validateRateLimits` from `src/lib/validation.ts`, plus clamp to team limits.
- Client: `type="number"`, `min=0`, `max=teamLimit`.

### 5. Security

- PATCH route reuses the DELETE auth pattern (team membership check).
- Protected by `keysApiLimiter`.
- Inputs sanitized and validated server-side.

## Flow Diagrams

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Dashboard
    participant API as /api/keys
    participant DB as Supabase

    Note over U,DB: Create Key with Limits
    U->>UI: Fill name + limits
    UI->>API: POST {teamId, name, rateLimitMonth, rateLimitMinute}
    API->>DB: SELECT team limits
    API->>API: clamp(value, team_limit)
    API->>DB: INSERT key with limits
    API->>UI: {id, name, value, limits}
    UI->>U: Show key (one-time)

    Note over U,DB: Edit Key Limits
    U->>UI: Click Edit, modify limits/name
    UI->>API: PATCH /keys/:id {name, rateLimitMonth, rateLimitMinute}
    API->>DB: Verify team membership
    API->>DB: SELECT team limits
    API->>API: clamp + validate
    API->>DB: UPDATE key
    API->>UI: {success}

    Note over U,DB: Delete Key (type "delete")
    U->>UI: Click Delete
    UI->>U: "Type delete to confirm"
    U->>UI: Types "delete"
    UI->>API: DELETE /keys/:id
    API->>DB: SET status=inactive
    API->>UI: {success}
```
