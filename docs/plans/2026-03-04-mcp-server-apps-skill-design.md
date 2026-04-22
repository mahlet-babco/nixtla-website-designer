# Nixtla MCP Server, Apps, Skill & /agents Page — Design

**Date:** 2026-03-04
**Status:** Approved

## Overview

Build a complete MCP (Model Context Protocol) integration for Nixtla, enabling external developers to use AI agents (Claude, Copilot, Goose, Codex, etc.) to interact with the Nixtla forecasting and anomaly detection API. The deliverables are:

1. **Hosted MCP Server** — Next.js API route at `/api/mcp` proxying to `api.nixtla.io`
2. **MCP Apps** — Interactive chart visualizations (forecast + anomaly) rendered inside MCP clients
3. **Claude Code Skill** — Knowledge pack for data parsing, parameter expertise, and explainability
4. **`/agents` Page** — Marketing + docs hybrid page with setup instructions

## Architecture

```mermaid
graph TB
    subgraph "MCP Clients"
        CD[Claude Desktop]
        CC[Claude Code]
        CP[GitHub Copilot]
        GO[Goose]
        CX[Codex]
    end

    subgraph "nixtla.io (Vercel)"
        MCP["/api/mcp<br/>StreamableHTTP MCP Server"]
        APP1["ui://nixtla/forecast-chart<br/>Forecast Visualizer App"]
        APP2["ui://nixtla/anomaly-chart<br/>Anomaly Detector App"]
        SKILL["public/skill/nixtla-forecasting/<br/>Claude Code Skill"]
        PAGE["/agents Page"]
    end

    subgraph "Nixtla API"
        API["api.nixtla.io/v2/*"]
    end

    CD -->|"MCP Protocol<br/>(StreamableHTTP)"| MCP
    CC --> MCP
    CP --> MCP
    GO --> MCP
    CX --> MCP

    MCP -->|"Proxy with<br/>user's API key"| API
    MCP -->|"Serves UI resources"| APP1
    MCP -->|"Serves UI resources"| APP2

    CC -->|"Manual install"| SKILL
    PAGE -->|"Documents"| MCP
    PAGE -->|"Documents"| SKILL
```

## 1. MCP Server (`/api/mcp`)

### Route

`src/app/api/mcp/route.ts` — Handles POST requests using `@modelcontextprotocol/sdk` with `StreamableHTTPServerTransport`.

### Authentication

- Public endpoint (no Supabase auth required)
- Users pass their Nixtla API key as a tool argument (`apiKey` field)
- The server forwards it as `Bearer <key>` to `api.nixtla.io`
- Rate limiting applied in `src/proxy.ts` to prevent abuse

### Tools

| Tool Name | Nixtla Endpoint | Has MCP App |
|-----------|----------------|-------------|
| `forecast` | `POST /v2/forecast` | Yes (forecast-chart) |
| `historic_forecast` | `POST /v2/historic_forecast` | Yes (forecast-chart) |
| `anomaly_detection` | `POST /v2/anomaly_detection` | Yes (anomaly-chart) |
| `online_anomaly_detection` | `POST /v2/online_anomaly_detection` | Yes (anomaly-chart) |
| `finetune` | `POST /v2/finetune` | No |
| `list_finetuned_models` | `GET /v2/finetuned_models` | No |
| `get_finetuned_model` | `GET /v2/finetuned_models/{id}` | No |
| `delete_finetuned_model` | `DELETE /v2/finetuned_models/{id}` | No |
| `validate_api_key` | `GET /validate_api_key` | No |

Each tool has a typed `inputSchema` matching the Nixtla API parameters. Forecast and anomaly tools declare `_meta.ui.resourceUri` pointing to their respective MCP App.

### Server Logic

```
src/mcp/
├── server.ts              # McpServer instance, tool + resource registration
├── tools/
│   ├── forecast.ts        # forecast + historic_forecast tools
│   ├── anomaly.ts         # anomaly_detection + online_anomaly_detection tools
│   ├── finetune.ts        # finetune + model management tools
│   └── validate.ts        # validate_api_key tool
└── proxy.ts               # Shared fetch helper to api.nixtla.io
```

## 2. MCP Apps (Interactive Charts)

### Forecast Visualizer (`ui://nixtla/forecast-chart.html`)

- **Trigger:** `forecast` and `historic_forecast` tool results
- **Chart:** Area chart with line overlay (Recharts)
- **Features:**
  - Historical data as solid line
  - Forecast values as dashed line
  - Prediction intervals as shaded bands (when `level` provided)
  - Multiple series support with color differentiation
  - Hover tooltips with exact values
  - Legend with series names
- **Interactions:**
  - "Refresh Forecast" button calls `forecast` tool again
  - Zoom/pan

### Anomaly Detection Visualizer (`ui://nixtla/anomaly-chart.html`)

- **Trigger:** `anomaly_detection` and `online_anomaly_detection` tool results
- **Chart:** Line chart with scatter overlay for anomaly markers
- **Features:**
  - Time series as solid line
  - Prediction interval bands
  - Red dot markers on anomalous points
  - Anomaly score on hover
- **Interactions:**
  - Click anomaly points for details

### Design System in Apps

Since MCP Apps render in sandboxed iframes, we bundle the Nixtla design system directly:

- **CSS variables** from `globals.css` (both light and dark mode sets)
- **Fonts:** NeueMontreal (headings/labels) and Supply (buttons) loaded from public URLs or base64
- **shadcn chart conventions:** `--chart-1` through `--chart-5` for multi-series
- **Prediction bands:** `--accent` with opacity
- **Anomaly markers:** `--destructive` (red)
- **Card wrapper:** Matches `bg-card border border-border rounded-lg` visual treatment

### Dark/Light Theme Support

```css
:root {
  --background: #f6f4f0;
  --foreground: #222121;
  --card: #ffffff;
  --border: #222121;
  /* ... all tokens */
}

@media (prefers-color-scheme: dark) {
  :root:not(.light) {
    --background: #222121;
    --foreground: #dedddd;
    --card: #272521;
    --border: rgba(212, 212, 216, 0.6);
    /* ... dark tokens */
  }
}
```

The host can also pass `{ theme: "dark" | "light" }` in tool result data for explicit override.

### Build

- Vite + `vite-plugin-singlefile` bundles each app into a self-contained HTML file
- React + Recharts used inside the iframe (bundled inline)
- Output: `dist/mcp/forecast-chart.html` and `dist/mcp/anomaly-chart.html`
- `build:mcp-apps` script added to `package.json`, hooked into `prebuild`

### File Structure

```
src/mcp/apps/
├── forecast-chart.html      # Entry HTML
├── anomaly-chart.html       # Entry HTML
├── src/
│   ├── forecast-app.tsx     # Forecast chart React app
│   ├── anomaly-app.tsx      # Anomaly chart React app
│   ├── chart-utils.ts       # Shared chart helpers
│   └── styles.css           # Bundled Nixtla design tokens
└── vite.config.ts           # Builds the HTML apps
```

## 3. Claude Code Skill

### Location

`public/skill/nixtla-forecasting/` — served statically from the website for easy reference.

### Structure

```
public/skill/nixtla-forecasting/
├── skill.md              # Main skill instructions
└── examples/
    ├── forecast.md       # Example: basic forecast workflow
    └── anomaly.md        # Example: anomaly detection workflow
```

### Skill Content (`skill.md`)

1. **MCP Server config** — Tells the agent to connect to `https://nixtla.io/api/mcp`
2. **Data parsing knowledge:**
   - Detect `unique_id`, `ds`, `y` columns in CSV/Excel/JSON
   - Handle multiple time series (long format)
   - Detect and format exogenous variables (`X`, `X_future`)
   - Infer frequency (`freq`) from timestamp patterns
3. **Parameter expertise:**
   - `h` (horizon): based on data frequency and user intent
   - `level`: confidence intervals (default `[80, 95]`)
   - `model`: `timegpt-1` for short-horizon, `timegpt-1-long-horizon` for longer
   - `finetune_steps`: when domain-specific patterns exist
   - Exogenous variables: when external factors affect the forecast
4. **Result interpretation:**
   - Mean forecast vs prediction intervals
   - What wide/narrow intervals mean
   - Anomaly scores and significance
   - Connecting results to business context
5. **Best practices:**
   - Data requirements (minimum observations per frequency)
   - Handling missing values
   - When to use cross-validation

### Installation

```bash
# Copy to global skills
cp -r nixtla-forecasting ~/.claude/skills/

# Or add MCP server to project .mcp.json:
{
  "mcpServers": {
    "nixtla": { "url": "https://nixtla.io/api/mcp" }
  }
}
```

Future: publish to skill marketplace.

## 4. `/agents` Page

### Route

`src/app/agents/page.tsx` (server component)

### Components

`src/components/agents/` directory with section components.

### Page Layout

```
┌─────────────────────────────────────────────┐
│  Hero Section                                │
│  "Nixtla for AI Agents"                     │
│  Subtitle about MCP integration              │
│  [Get API Key] [View Docs]                   │
├─────────────────────────────────────────────┤
│  Logos Bar                                   │
│  "Works with" — Claude, Copilot, Goose,     │
│  Codex, Gemini CLI, Cline                    │
├─────────────────────────────────────────────┤
│  How It Works (3-step)                       │
│  1. Connect → 2. Ask → 3. Visualize         │
├─────────────────────────────────────────────┤
│  MCP Server Section                          │
│  Capabilities grid + connection config JSON  │
│  Supported tools grid with icons             │
├─────────────────────────────────────────────┤
│  MCP Apps Section                            │
│  Screenshots of chart apps                   │
│  "Interactive visualizations in your chat"   │
├─────────────────────────────────────────────┤
│  Skill Section                               │
│  What the skill adds + install commands      │
├─────────────────────────────────────────────┤
│  CTA Section                                 │
│  "Start forecasting with AI agents"          │
│  [Get API Key] [Read Docs]                   │
└─────────────────────────────────────────────┘
```

### Design

- Use shadcnblocks for Hero, Logos, CTA (search registry, adapt to design system)
- Custom sections for MCP Server, Apps, Skill with code blocks
- `SectionHeader` for titles, `section` elements with standard spacing
- Code blocks with syntax highlighting + copy-to-clipboard
- All semantic color classes, NeueMontreal + Supply fonts
- `data-track-event` on all interactive elements

## 5. Cross-Cutting

### Dependencies

```
@modelcontextprotocol/sdk          # MCP server SDK
@modelcontextprotocol/ext-apps     # MCP Apps server + client
vite-plugin-singlefile             # Bundle HTML apps (dev dep)
```

Note: `vite` is already a transitive dependency.

### Build Pipeline

- `build:mcp-apps` — Runs Vite to bundle chart HTML files into `dist/mcp/`
- Hooked into existing `prebuild` script

### Navbar

Add `{ href: "/agents", label: "Agents" }` between "Developers" and "Use Cases".

### Security

- `/api/mcp` is public; rate limited in `src/proxy.ts`
- No API keys stored server-side
- MCP Apps sandboxed in iframes
- Input validation on all tool parameters before proxying
- CSP headers on MCP App HTML

### Testing

- Unit tests for MCP server tool registration + parameter validation
- Unit tests for API proxy (mock `api.nixtla.io`)
- Integration test for `/api/mcp` request/response format
- Snapshot tests for MCP App HTML
- Analytics coverage test for `/agents` page components
- Theme consistency test for semantic class usage

### Files to Create/Modify

| Action | File |
|--------|------|
| Create | `src/app/api/mcp/route.ts` |
| Create | `src/mcp/server.ts` |
| Create | `src/mcp/proxy.ts` |
| Create | `src/mcp/tools/forecast.ts` |
| Create | `src/mcp/tools/anomaly.ts` |
| Create | `src/mcp/tools/finetune.ts` |
| Create | `src/mcp/tools/validate.ts` |
| Create | `src/mcp/apps/forecast-chart.html` |
| Create | `src/mcp/apps/anomaly-chart.html` |
| Create | `src/mcp/apps/src/forecast-app.tsx` |
| Create | `src/mcp/apps/src/anomaly-app.tsx` |
| Create | `src/mcp/apps/src/chart-utils.ts` |
| Create | `src/mcp/apps/src/styles.css` |
| Create | `src/mcp/apps/vite.config.ts` |
| Create | `src/app/agents/page.tsx` |
| Create | `src/components/agents/Hero.tsx` |
| Create | `src/components/agents/LogosBar.tsx` |
| Create | `src/components/agents/HowItWorks.tsx` |
| Create | `src/components/agents/MCPServerSection.tsx` |
| Create | `src/components/agents/MCPAppsSection.tsx` |
| Create | `src/components/agents/SkillSection.tsx` |
| Create | `src/components/agents/AgentsCTA.tsx` |
| Create | `public/skill/nixtla-forecasting/skill.md` |
| Create | `public/skill/nixtla-forecasting/examples/forecast.md` |
| Create | `public/skill/nixtla-forecasting/examples/anomaly.md` |
| Create | Tests for all new code |
| Modify | `src/components/Navbar.tsx` (add Agents route) |
| Modify | `src/proxy.ts` (add rate limiting for `/api/mcp`) |
| Modify | `package.json` (new deps + scripts) |
| Modify | `architecture.md` (document MCP additions) |
| Modify | `TODO.md` (mark tasks done) |
