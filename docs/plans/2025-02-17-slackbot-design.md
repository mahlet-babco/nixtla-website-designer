# Nixtla Slackbot Design

**Date:** 2025-02-17
**Status:** Approved
**Author:** Claude + Eduardo

## Purpose

Internal Slack bot that lets Nixtla team members ask questions about the website analytics, database, and HubSpot CRM — and request website changes via PR — all from Slack.

## Architecture Overview

```mermaid
graph TB
    subgraph Slack
        U[Team Member] -->|@mentions slackbot| SC[Slack Channel]
    end

    subgraph "Vercel (packages/slackbot)"
        SC -->|Event webhook| NR["/api/slack/events<br/>(Nitro route)"]
        NR -->|Ack + emoji + message| SC
        NR -->|waitUntil| AG[Claude Agent<br/>Vercel AI SDK]

        AG -->|tool calls| T1[analytics.ts<br/>Plausible API]
        AG -->|tool calls| T2[database.ts<br/>Supabase reads]
        AG -->|tool calls| T3[hubspot.ts<br/>HubSpot SDK]
        AG -->|tool calls| T4[github.ts<br/>Claude Code CLI]
        AG -->|tool calls| T5[vercel.ts<br/>Vercel API]

        AG -->|log every action| LOG[logger.ts]
    end

    subgraph "External Services"
        T1 --> PL[Plausible Analytics]
        T2 --> SB[(Supabase DB)]
        T3 --> HS[HubSpot CRM]
        T4 --> GH[GitHub API]
        T5 --> VA[Vercel API]
        LOG --> SB
    end

    AG -->|result in thread| SC
```

## Monorepo Structure

```
nixtla/web (root)
├── src/                           # Existing Next.js website
├── packages/
│   └── slackbot/
│       ├── src/
│       │   ├── app.ts             # Bolt app setup + event handlers
│       │   ├── agent.ts           # Claude AI agent with tool orchestration
│       │   ├── logger.ts          # Action logging to Supabase
│       │   ├── routes/
│       │   │   └── slack/
│       │   │       └── events.ts  # Nitro route: /api/slack/events
│       │   └── tools/
│       │       ├── analytics.ts   # Plausible API queries
│       │       ├── database.ts    # Supabase read-only queries
│       │       ├── hubspot.ts     # HubSpot CRM reads
│       │       ├── github.ts      # PR creation via Claude Code CLI
│       │       └── vercel.ts      # Deployments, runtime logs, build logs
│       ├── nitro.config.ts
│       ├── package.json
│       ├── tsconfig.json
│       └── vercel.json
├── package.json                   # Bun workspaces config
└── bun.lock
```

Uses **Bun workspaces** for monorepo management. The slackbot package deploys independently to Vercel as its own project.

## Technology Stack

| Component | Technology | Reason |
|-----------|-----------|--------|
| Slack framework | `@slack/bolt` + `@vercel/slack-bolt` | Official Slack SDK + Vercel adapter for serverless |
| Server framework | Nitro | Used by @vercel/slack-bolt template, handles routing |
| LLM | Claude (Anthropic) via Vercel AI SDK | Best reasoning + function calling, great at code generation for PRs |
| Analytics | Plausible Analytics (cloud or self-hosted) | Excellent REST API, privacy-friendly, lightweight |
| Database | Supabase (existing) | Already configured, service role key available |
| CRM | HubSpot via `@hubspot/api-client` | Official SDK, v3 API, read-only access |
| PR creation | Claude Code CLI | Can handle complex code changes, not just content edits |
| Deployment | Vercel serverless | Already the deployment platform, 800s max duration on Pro |

## Slack Interaction Flow

```mermaid
sequenceDiagram
    participant U as Team Member
    participant S as Slack
    participant B as Slackbot (Vercel)
    participant C as Claude Agent
    participant D as Data Source

    U->>S: @slackbot how many users signed up last week?
    S->>B: Event webhook
    B->>S: React with 👀 emoji
    B->>S: Reply in thread: "Let me check..."
    B->>C: Parse intent + select tools
    C->>D: Execute tool (Supabase query)
    D-->>C: Query results
    C->>B: Formatted response
    B->>S: Post result in thread (Block Kit)
    B->>S: Remove 👀, add ✅
    B->>D: Log action to slackbot_action_logs
```

### Trigger Conditions

The slackbot responds to:
- Direct `@slackbot` mentions in channels
- Direct messages (DMs) to the slackbot

It does NOT respond to:
- General channel messages without @mention
- Messages from other bots
- Edited messages (to prevent re-processing)

### Emoji Reactions

| Emoji | Meaning |
|-------|---------|
| 👀 | Seen, processing |
| ✅ | Completed successfully |
| ❌ | Error occurred |
| 🔄 | Long-running task in progress |

### Acknowledgment Messages

The slackbot varies its instant replies naturally:
- "On it!"
- "Let me check..."
- "Looking into that now..."
- "Give me a sec..."
- "Checking the data..."

### Response Format

Results are formatted using **Slack Block Kit**:
- Tables for data (users, deals, page views)
- Code blocks for technical info
- Links for PRs, dashboards, docs
- Summaries for large datasets (with option to "show more")

## Data Source Tools

### 1. Analytics (`analytics.ts`) — Plausible

Plausible Analytics REST API provides:
- **Timeseries**: page views, visitors, bounce rate, visit duration over time
- **Breakdown**: top pages, referrers, countries, devices, browsers, UTM params
- **Aggregate**: totals for any metric over a date range
- **Filters**: by page path, source, country, device, etc.

API endpoints used:
- `GET /api/v1/stats/timeseries` — time series data
- `GET /api/v1/stats/breakdown` — breakdown by dimension
- `GET /api/v1/stats/aggregate` — aggregate metrics

Requires: `PLAUSIBLE_API_KEY` and `PLAUSIBLE_SITE_ID` env vars.

### 2. Database (`database.ts`) — Supabase

Read-only queries using `SUPABASE_SERVICE_ROLE_KEY` (already exists):
- User count, signups over time periods
- API key listings (keys are **masked** — e.g., `sk-...a3f2`)
- Usage statistics (calls per user/key, time ranges)
- Team information and membership

**Enforced read-only**: Tool only executes SELECT queries. No INSERT/UPDATE/DELETE except for logging.

### 3. HubSpot (`hubspot.ts`) — CRM

Using `@hubspot/api-client` SDK (v13+):
- **Contacts**: search, list, count, filter by properties. All fields visible (name, email, phone, company, etc.)
- **Companies**: lookup, list, search by name/domain
- **Deals**: pipeline stages, values, counts, close dates
- **Associations**: contacts ↔ companies ↔ deals relationships

All read-only. No creates, updates, or deletes.

### 4. GitHub (`github.ts`) — PR Creation

Uses **Claude Code CLI** for intelligent code changes:
1. Slackbot receives change request (e.g., "update pricing to $99/mo")
2. Spawns Claude Code CLI process with the task description
3. Claude Code: clones repo → creates branch → makes changes → pushes → creates PR
4. Returns PR URL to the Slack thread
5. Scoped to `Nixtla/web` repo only

Claude Code CLI flags:
- `--allowedTools` to restrict capabilities
- Runs in `/tmp` directory for isolation

### 5. Vercel (`vercel.ts`) — Platform Data

Using Vercel REST API:
- Deployment list, status, build logs
- Runtime logs (errors, warnings)
- Project configuration

### 6. Logger (`logger.ts`) — Audit Trail

Every tool invocation logged to `slackbot_action_logs` table:

```sql
CREATE TABLE slackbot_action_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    slack_user_id TEXT NOT NULL,
    slack_user_name TEXT,
    slack_channel_id TEXT NOT NULL,
    slack_channel_name TEXT,
    slack_message_ts TEXT,
    tool_name TEXT NOT NULL,
    query TEXT NOT NULL,
    result_summary TEXT,
    duration_ms INTEGER,
    status TEXT CHECK (status IN ('success', 'error')) NOT NULL,
    error_message TEXT,
    metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_slackbot_logs_user ON slackbot_action_logs(slack_user_id);
CREATE INDEX idx_slackbot_logs_tool ON slackbot_action_logs(tool_name);
CREATE INDEX idx_slackbot_logs_created ON slackbot_action_logs(created_at DESC);
```

## Security & Permissions

### Access Control
- **Slack workspace only** — verified via `SLACK_SIGNING_SECRET`
- **All Nixtla workspace members** can use the slackbot (internal tool)
- **Rate limiting**: Max 5 concurrent requests per user

### Secrets (Environment Variables)

```
SLACK_BOT_TOKEN           # Slack Bot OAuth token (xoxb-...)
SLACK_SIGNING_SECRET      # Slack request signature verification
ANTHROPIC_API_KEY         # Claude for intent parsing + tool calling
SUPABASE_SERVICE_ROLE_KEY # Already exists — read-only DB queries
HUBSPOT_API_KEY           # Already exists (pat-na1-...)
GITHUB_TOKEN              # Already exists — needs write scope for PRs
PLAUSIBLE_API_KEY         # Plausible Analytics API key
PLAUSIBLE_SITE_ID         # Plausible site identifier
```

### Safety Guardrails

- Claude agent system prompt explicitly restricts to read-only operations
- Tool definitions enforce: SELECT only (Supabase), GET only (HubSpot), read-only (Plausible)
- GitHub tool scoped to `Nixtla/web` repo only
- Claude Code CLI runs with `--allowedTools` restrictions
- API keys **masked** in all responses (e.g., `sk-...a3f2`)
- All other data fields shown in full (internal company use)
- Every query and result logged to `slackbot_action_logs` for audit

## Example Interactions

**Analytics query:**
> @slackbot what are the top 10 pages this week?

```
📊 Top 10 Pages (Feb 10-17, 2025)

| Page                    | Views | Visitors |
|-------------------------|-------|----------|
| /                       | 4,231 | 2,847    |
| /pricing                | 1,892 | 1,423    |
| /documentation/timegpt  | 1,156 |   834    |
| /blog/timegpt-2         |   987 |   721    |
| ...                     |       |          |

Source: Plausible Analytics
```

**Database query:**
> @slackbot how many users signed up in January?

```
👥 User Signups — January 2025

Total new signups: 342
Week 1: 78 | Week 2: 91 | Week 3: 84 | Week 4: 89

Top signup sources: Direct (45%), Google (32%), GitHub (15%), Other (8%)
```

**HubSpot query:**
> @slackbot show me deals in the negotiation stage

```
💰 Deals in Negotiation (5 deals)

1. Acme Corp — $45,000/yr — Contact: Jane Smith
2. TechStart Inc — $12,000/yr — Contact: Bob Jones
3. ...

Total pipeline value: $124,000
```

**Website change:**
> @slackbot update the hero section tagline to "Predict the future with AI"

```
🔄 Creating PR for website change...

✅ PR created: Nixtla/web#247
"Update hero section tagline"
https://github.com/Nixtla/web/pull/247

Preview: https://nixtla-web-git-update-hero-tagline.vercel.app
```

## Future Considerations

- **Conversation memory**: Multi-turn conversations within a Slack thread (agent remembers context)
- **Scheduled reports**: "Send me weekly analytics every Monday at 9am"
- **Write operations**: Phase 2 could add HubSpot contact creation, deal updates (with confirmation flow)
- **Google Analytics integration**: If deeper funnel analysis is needed beyond Plausible
- **PostHog**: If product analytics (feature flags, session replays) become relevant
