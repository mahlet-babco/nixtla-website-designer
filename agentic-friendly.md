# Making the Dashboard Agentic-Friendly

This document is for the Nixtla team to follow when making the dashboard agentic-friendly.

## Goal

Enable AI agents (Claude, GPT, custom bots) to autonomously obtain and manage Nixtla API keys and use the forecasting/anomaly-detection APIs — without a human clicking through the UI.

---

## Current State

- Dashboard requires browser-based Supabase OAuth login
- Free trial: 10k API calls per account
- No programmatic API for key provisioning or account management

---

## Plan

### 1. Machine-to-Machine Auth Endpoint

Create a `/api/auth/token` endpoint that accepts:

- An API key + secret pair (for existing accounts)
- Or OAuth client credentials (for agent platforms)

Returns a short-lived JWT that agents use for subsequent dashboard API calls.

### 2. API Key Provisioning Endpoint

`POST /api/keys` — Create a new API key programmatically.

- Requires authenticated session (JWT from step 1)
- Returns `{ apiKey, createdAt, expiresAt, callsRemaining }`
- One active free-tier key per account (prevents abuse)
- Agents can also `GET /api/keys` to list keys and `DELETE /api/keys/:id` to revoke

### 3. Usage & Billing Query Endpoint

`GET /api/usage` — Returns current usage stats.

- `{ totalCalls, callsRemaining, plan, billingCycleEnd }`
- Agents can check remaining calls before making requests
- Enables agents to alert users when nearing limits

### 4. API Discoverability

- Publish an OpenAPI spec at `/api/openapi.json`
- Publish an MCP (Model Context Protocol) server descriptor so Claude and other LLM agents can discover available tools
- Include clear error responses with `retryAfter` headers and human-readable messages

### 5. Revenue Protection Strategy

| Concern                                 | Solution                                                     |
| --------------------------------------- | ------------------------------------------------------------ |
| Free trial abuse (multiple accounts)    | One free key per verified email; require email verification  |
| Agents burning through 50 calls quickly | Return `X-RateLimit-Remaining` headers; agents self-throttle |
| No payment after trial                  | API returns `402 Payment Required` with upgrade URL          |
| Agent-generated load spikes             | Per-key rate limiting (e.g. 10 req/s free, 100 req/s paid)   |

### 6. Agent-Friendly Pricing Tiers

| Tier       | Calls/month | Price  | Notes                                |
| ---------- | ----------- | ------ | ------------------------------------ |
| Free Trial | 10000       | $0     | One month free trial, no CC required |
| Enterprise | Custom      | Custom |                                      |

Agents can upgrade a user's plan via `POST /api/billing/upgrade` (requires user confirmation link sent to email — agents cannot complete payment autonomously).

---

## Implementation Order

1. **API key CRUD endpoints** — highest value, enables basic agent usage
2. **Usage endpoint** — agents need to know remaining calls
3. **OpenAPI + MCP spec** — discoverability
4. **Client credentials auth** — enables headless agent auth
5. **Billing endpoints** — self-serve upgrades
6. **Rate limiting headers** — production hardening
