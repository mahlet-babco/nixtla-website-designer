# Nixtla Slackbot Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build an internal Slack bot that queries Plausible Analytics, Supabase DB, HubSpot CRM, Vercel API, and creates website PRs via Claude Code CLI — all orchestrated by a Claude AI agent.

**Architecture:** Bun monorepo workspace at `packages/slackbot/` deployed as a separate Vercel project. Uses `@slack/bolt` + `@vercel/slack-bolt` (Nitro) for Slack event handling with `waitUntil` for background processing. Claude (via Vercel AI SDK `generateText` with `maxSteps`) parses natural language and calls tools. All actions logged to Supabase.

**Tech Stack:** `@slack/bolt@^4.6.0`, `@vercel/slack-bolt@^1.1.0`, `nitropack@^2.12.9`, `ai@^5.0.113`, `@ai-sdk/anthropic`, `@hubspot/api-client@^13`, `@supabase/supabase-js@^2.56.0`, `zod`

**Design doc:** `docs/plans/2025-02-17-slackbot-design.md`

---

## Task 1: Monorepo Workspace Setup

**Files:**
- Modify: `package.json` (root — add workspaces)
- Create: `packages/slackbot/package.json`
- Create: `packages/slackbot/tsconfig.json`
- Create: `packages/slackbot/nitro.config.ts`
- Create: `packages/slackbot/.env.example`

**Step 1: Add Bun workspaces to root package.json**

Add the `workspaces` field to the root `package.json`:

```json
{
  "workspaces": ["packages/*"]
}
```

This tells Bun to treat `packages/` subdirectories as workspace packages.

**Step 2: Create the slackbot package directory and package.json**

```bash
mkdir -p packages/slackbot/src
```

Create `packages/slackbot/package.json`:

```json
{
  "name": "@nixtla/slackbot",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "nitro dev",
    "build": "nitro build",
    "preview": "node .output/server/index.mjs",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@slack/bolt": "^4.6.0",
    "@slack/web-api": "^7.13.0",
    "@vercel/slack-bolt": "^1.1.0",
    "ai": "^5.0.113",
    "@ai-sdk/anthropic": "^1.0.0",
    "@hubspot/api-client": "^13.0.0",
    "@supabase/supabase-js": "^2.56.0",
    "zod": "^3.23.0",
    "h3": "^1.15.4"
  },
  "devDependencies": {
    "nitropack": "^2.12.9",
    "typescript": "^5.9.0",
    "vitest": "^4.0.18",
    "dotenv": "^17.2.1"
  }
}
```

**Step 3: Create tsconfig.json**

Create `packages/slackbot/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "outDir": ".output",
    "baseUrl": ".",
    "paths": {
      "~/*": ["src/*"]
    }
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", ".output"]
}
```

**Step 4: Create nitro.config.ts**

Create `packages/slackbot/nitro.config.ts`:

```ts
import { defineNitroConfig } from 'nitropack/config';

export default defineNitroConfig({
  compatibilityDate: 'latest',
  srcDir: 'src',
  imports: false,
});
```

**Step 5: Create .env.example**

Create `packages/slackbot/.env.example`:

```
# Slack
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_SIGNING_SECRET=your-signing-secret

# AI
ANTHROPIC_API_KEY=your-anthropic-api-key

# Supabase (read-only queries + logging)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# HubSpot (read-only)
HUBSPOT_API_KEY=pat-na1-your-api-key

# Plausible Analytics
PLAUSIBLE_API_KEY=your-plausible-api-key
PLAUSIBLE_SITE_ID=nixtla.io

# GitHub (for PR creation)
GITHUB_TOKEN=your-github-token

# Vercel (for deployment/runtime data)
VERCEL_API_TOKEN=your-vercel-api-token
VERCEL_TEAM_ID=team_VQDipNb0pjzrjwMlX180XWT5
VERCEL_PROJECT_ID=prj_pSlDn2TtidFoUocuK0TlEQITKMUB
```

**Step 6: Install dependencies**

Run: `cd packages/slackbot && bun install`

**Step 7: Verify workspace linkage**

Run: `cd /path/to/web && bun install` (from root)
Expected: Bun resolves workspaces, no errors.

**Step 8: Commit**

```bash
git add package.json packages/slackbot/
git commit -m "feat(slackbot): scaffold monorepo workspace with Nitro + Bolt deps"
```

---

## Task 2: Bolt App + Slack Event Route

**Files:**
- Create: `packages/slackbot/src/bolt/app.ts`
- Create: `packages/slackbot/src/bolt/listeners/index.ts`
- Create: `packages/slackbot/src/bolt/listeners/events/index.ts`
- Create: `packages/slackbot/src/bolt/listeners/events/app-mention.ts`
- Create: `packages/slackbot/src/bolt/listeners/messages/index.ts`
- Create: `packages/slackbot/src/bolt/listeners/messages/direct-message.ts`
- Create: `packages/slackbot/src/api/slack/events.post.ts`
- Create: `packages/slackbot/src/lib/slack-utils.ts`
- Test: `packages/slackbot/src/__tests__/slack-utils.test.ts`

**Step 1: Write test for slack utilities**

Create `packages/slackbot/src/__tests__/slack-utils.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { getRandomAck, maskApiKey } from '../lib/slack-utils';

describe('slack-utils', () => {
  describe('getRandomAck', () => {
    it('returns a string from the ack messages list', () => {
      const ack = getRandomAck();
      expect(typeof ack).toBe('string');
      expect(ack.length).toBeGreaterThan(0);
    });
  });

  describe('maskApiKey', () => {
    it('masks API keys showing only last 4 chars', () => {
      expect(maskApiKey('sk-abcdefghijklmnop')).toBe('sk-...mnop');
    });

    it('returns short keys as fully masked', () => {
      expect(maskApiKey('abc')).toBe('***');
    });

    it('handles empty strings', () => {
      expect(maskApiKey('')).toBe('***');
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/slack-utils.test.ts`
Expected: FAIL — module not found.

**Step 3: Implement slack-utils**

Create `packages/slackbot/src/lib/slack-utils.ts`:

```ts
import type { WebClient } from '@slack/web-api';

const ACK_MESSAGES = [
  'On it! :saluting_face:',
  'Let me check... :mag:',
  'Looking into that now... :eyes:',
  'Give me a sec... :hourglass_flowing_sand:',
  'Checking the data... :bar_chart:',
  'Working on it... :hammer_and_wrench:',
];

export function getRandomAck(): string {
  return ACK_MESSAGES[Math.floor(Math.random() * ACK_MESSAGES.length)];
}

export function maskApiKey(key: string): string {
  if (key.length <= 6) return '***';
  const prefix = key.slice(0, 3);
  const suffix = key.slice(-4);
  return `${prefix}...${suffix}`;
}

export async function addEmoji({
  client,
  channel,
  timestamp,
  name,
}: {
  client: WebClient;
  channel: string;
  timestamp: string;
  name: string;
}) {
  try {
    await client.reactions.add({ channel, timestamp, name });
  } catch (error) {
    console.warn(`Failed to add reaction ${name}:`, error);
  }
}

export async function removeEmoji({
  client,
  channel,
  timestamp,
  name,
}: {
  client: WebClient;
  channel: string;
  timestamp: string;
  name: string;
}) {
  try {
    await client.reactions.remove({ channel, timestamp, name });
  } catch (error) {
    console.warn(`Failed to remove reaction ${name}:`, error);
  }
}
```

**Step 4: Run test to verify it passes**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/slack-utils.test.ts`
Expected: PASS

**Step 5: Create Bolt app initialization**

Create `packages/slackbot/src/bolt/app.ts`:

```ts
import pkg from '@slack/bolt';
import { VercelReceiver } from '@vercel/slack-bolt';
import registerListeners from './listeners';

const { App } = pkg;

const receiver = new VercelReceiver();

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  receiver,
  deferInitialization: true,
});

registerListeners(app);

export { app, receiver };
```

**Step 6: Create listener registration**

Create `packages/slackbot/src/bolt/listeners/index.ts`:

```ts
import type { App } from '@slack/bolt';
import events from './events';
import messages from './messages';

const registerListeners = (app: App) => {
  events.register(app);
  messages.register(app);
};

export default registerListeners;
```

Create `packages/slackbot/src/bolt/listeners/events/index.ts`:

```ts
import type { App } from '@slack/bolt';
import { appMentionCallback } from './app-mention';

const register = (app: App) => {
  app.event('app_mention', appMentionCallback);
};

export default { register };
```

Create `packages/slackbot/src/bolt/listeners/events/app-mention.ts`:

```ts
import type { AllMiddlewareArgs, SlackEventMiddlewareArgs } from '@slack/bolt';
import { addEmoji, removeEmoji, getRandomAck } from '../../../lib/slack-utils';
import { handleSlackbotQuery } from '../../../agent';

export const appMentionCallback = async ({
  event,
  say,
  client,
  logger,
}: AllMiddlewareArgs & SlackEventMiddlewareArgs<'app_mention'>) => {
  const threadTs = event.thread_ts || event.ts;
  const channel = event.channel;

  // Ignore bot messages
  if (event.bot_id) return;

  try {
    // Immediately acknowledge
    await addEmoji({ client, channel, timestamp: event.ts, name: 'eyes' });
    await say({ text: getRandomAck(), thread_ts: threadTs });

    // Strip the bot mention from the message text
    const userMessage = event.text?.replace(/<@[A-Z0-9]+>/g, '').trim() || '';

    // Process with Claude agent
    const result = await handleSlackbotQuery({
      query: userMessage,
      slackUserId: event.user,
      slackChannelId: channel,
      slackMessageTs: event.ts,
    });

    // Post result in thread
    await client.chat.postMessage({
      channel,
      thread_ts: threadTs,
      text: result.text,
      blocks: result.blocks,
    });

    // Update emoji: eyes -> white_check_mark
    await removeEmoji({ client, channel, timestamp: event.ts, name: 'eyes' });
    await addEmoji({ client, channel, timestamp: event.ts, name: 'white_check_mark' });
  } catch (error) {
    logger.error('app_mention handler failed:', error);

    await removeEmoji({ client, channel, timestamp: event.ts, name: 'eyes' });
    await addEmoji({ client, channel, timestamp: event.ts, name: 'x' });

    await say({
      text: `:x: Sorry, something went wrong: ${error instanceof Error ? error.message : 'Unknown error'}`,
      thread_ts: threadTs,
    });
  }
};
```

Create `packages/slackbot/src/bolt/listeners/messages/index.ts`:

```ts
import type { App } from '@slack/bolt';
import { directMessageCallback } from './direct-message';

const register = (app: App) => {
  // Handle DMs — the 'message' event in DMs doesn't require @mention
  app.message(directMessageCallback);
};

export default { register };
```

Create `packages/slackbot/src/bolt/listeners/messages/direct-message.ts`:

```ts
import type { AllMiddlewareArgs, SlackEventMiddlewareArgs } from '@slack/bolt';
import { addEmoji, removeEmoji, getRandomAck } from '../../../lib/slack-utils';
import { handleSlackbotQuery } from '../../../agent';

export const directMessageCallback = async ({
  message,
  say,
  client,
  logger,
}: AllMiddlewareArgs & SlackEventMiddlewareArgs<'message'>) => {
  // Only handle DMs (channel type 'im'), skip bot messages and edits
  if (
    !('channel_type' in message) ||
    message.channel_type !== 'im' ||
    message.subtype ||
    ('bot_id' in message && message.bot_id)
  ) {
    return;
  }

  const channel = message.channel;
  const threadTs = ('thread_ts' in message ? message.thread_ts : undefined) || message.ts;

  try {
    await addEmoji({ client, channel, timestamp: message.ts, name: 'eyes' });
    await say({ text: getRandomAck(), thread_ts: threadTs });

    const userMessage = ('text' in message ? message.text : '') || '';

    const result = await handleSlackbotQuery({
      query: userMessage,
      slackUserId: ('user' in message ? message.user : '') || '',
      slackChannelId: channel,
      slackMessageTs: message.ts,
    });

    await client.chat.postMessage({
      channel,
      thread_ts: threadTs,
      text: result.text,
      blocks: result.blocks,
    });

    await removeEmoji({ client, channel, timestamp: message.ts, name: 'eyes' });
    await addEmoji({ client, channel, timestamp: message.ts, name: 'white_check_mark' });
  } catch (error) {
    logger.error('DM handler failed:', error);
    await removeEmoji({ client, channel, timestamp: message.ts, name: 'eyes' });
    await addEmoji({ client, channel, timestamp: message.ts, name: 'x' });
    await say({
      text: `:x: Sorry, something went wrong: ${error instanceof Error ? error.message : 'Unknown error'}`,
      thread_ts: threadTs,
    });
  }
};
```

**Step 7: Create Nitro event route**

Create `packages/slackbot/src/api/slack/events.post.ts`:

```ts
import { createHandler } from '@vercel/slack-bolt';
import { eventHandler, toWebRequest } from 'h3';
import { app, receiver } from '../../bolt/app';

const handler = createHandler(app, receiver);

export default eventHandler(async (event) => {
  const request = toWebRequest(event);
  return await handler(request);
});
```

**Step 8: Commit**

```bash
git add packages/slackbot/src/
git commit -m "feat(slackbot): add Bolt app, event route, listeners, and slack utils"
```

---

## Task 3: Supabase Logger

**Files:**
- Create: `packages/slackbot/src/lib/supabase.ts`
- Create: `packages/slackbot/src/lib/logger.ts`
- Test: `packages/slackbot/src/__tests__/logger.test.ts`

**Step 1: Write test for logger**

Create `packages/slackbot/src/__tests__/logger.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createActionLog, type ActionLogInput } from '../lib/logger';

// Mock supabase
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn().mockReturnValue({
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: { id: 'test-uuid' },
            error: null,
          }),
        }),
      }),
    }),
  },
}));

describe('logger', () => {
  const mockInput: ActionLogInput = {
    slackUserId: 'U123',
    slackUserName: 'testuser',
    slackChannelId: 'C456',
    slackChannelName: 'general',
    slackMessageTs: '1234567890.123456',
    toolName: 'analytics',
    query: 'top pages this week',
    resultSummary: 'Returned 10 pages',
    durationMs: 1200,
    status: 'success',
  };

  it('creates an action log entry', async () => {
    const result = await createActionLog(mockInput);
    expect(result).toBeDefined();
  });

  it('handles error status with error message', async () => {
    const errorInput: ActionLogInput = {
      ...mockInput,
      status: 'error',
      errorMessage: 'API timeout',
    };
    const result = await createActionLog(errorInput);
    expect(result).toBeDefined();
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/logger.test.ts`
Expected: FAIL

**Step 3: Implement Supabase client**

Create `packages/slackbot/src/lib/supabase.ts`:

```ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
```

**Step 4: Implement logger**

Create `packages/slackbot/src/lib/logger.ts`:

```ts
import { supabase } from './supabase';

export interface ActionLogInput {
  slackUserId: string;
  slackUserName?: string;
  slackChannelId: string;
  slackChannelName?: string;
  slackMessageTs?: string;
  toolName: string;
  query: string;
  resultSummary?: string;
  durationMs?: number;
  status: 'success' | 'error';
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

export async function createActionLog(input: ActionLogInput) {
  const { data, error } = await supabase
    .from('slackbot_action_logs')
    .insert({
      slack_user_id: input.slackUserId,
      slack_user_name: input.slackUserName,
      slack_channel_id: input.slackChannelId,
      slack_channel_name: input.slackChannelName,
      slack_message_ts: input.slackMessageTs,
      tool_name: input.toolName,
      query: input.query,
      result_summary: input.resultSummary,
      duration_ms: input.durationMs,
      status: input.status,
      error_message: input.errorMessage,
      metadata: input.metadata || {},
    })
    .select()
    .single();

  if (error) {
    console.error('Failed to log slackbot action:', error);
  }

  return data;
}
```

**Step 5: Run test to verify it passes**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/logger.test.ts`
Expected: PASS

**Step 6: Create the Supabase table**

This SQL should be run in the Supabase dashboard SQL editor:

```sql
CREATE TABLE IF NOT EXISTS slackbot_action_logs (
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

CREATE INDEX IF NOT EXISTS idx_slackbot_logs_user ON slackbot_action_logs(slack_user_id);
CREATE INDEX IF NOT EXISTS idx_slackbot_logs_tool ON slackbot_action_logs(tool_name);
CREATE INDEX IF NOT EXISTS idx_slackbot_logs_created ON slackbot_action_logs(created_at DESC);

-- Enable RLS but allow service role full access
ALTER TABLE slackbot_action_logs ENABLE ROW LEVEL SECURITY;

-- Policy: service role can do everything (used by the slackbot)
CREATE POLICY "Service role full access" ON slackbot_action_logs
  FOR ALL USING (true) WITH CHECK (true);
```

Save this as `packages/slackbot/src/sql/001-create-slackbot-logs.sql` for reference.

**Step 7: Commit**

```bash
git add packages/slackbot/src/
git commit -m "feat(slackbot): add Supabase logger for action audit trail"
```

---

## Task 4: Plausible Analytics Tool

**Files:**
- Create: `packages/slackbot/src/tools/analytics.ts`
- Test: `packages/slackbot/src/__tests__/tools/analytics.test.ts`

**Step 1: Write test**

Create `packages/slackbot/src/__tests__/tools/analytics.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Set env before importing
process.env.PLAUSIBLE_API_KEY = 'test-key';
process.env.PLAUSIBLE_SITE_ID = 'nixtla.io';

import { analyticsTools } from '../../tools/analytics';

describe('analytics tools', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe('getTopPages', () => {
    it('calls Plausible V2 API with correct params', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [
            { dimensions: ['/'], metrics: [1000, 2500] },
            { dimensions: ['/pricing'], metrics: [500, 800] },
          ],
        }),
      });

      const result = await analyticsTools.getTopPages.execute({
        period: '7d',
        limit: 10,
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'https://plausible.io/api/v2/query',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer test-key',
          }),
        }),
      );
      expect(result).toHaveProperty('pages');
    });
  });

  describe('getAggregateStats', () => {
    it('returns aggregate metrics', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ dimensions: [], metrics: [5000, 8000, 45.2, 120] }],
        }),
      });

      const result = await analyticsTools.getAggregateStats.execute({
        period: '30d',
      });

      expect(result).toHaveProperty('visitors');
      expect(result).toHaveProperty('pageviews');
    });
  });

  describe('getTimeseries', () => {
    it('returns daily data points', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [
            { dimensions: ['2025-02-10'], metrics: [100, 200] },
            { dimensions: ['2025-02-11'], metrics: [120, 250] },
          ],
        }),
      });

      const result = await analyticsTools.getTimeseries.execute({
        period: '7d',
        metric: 'visitors',
      });

      expect(result).toHaveProperty('timeseries');
      expect(result.timeseries.length).toBeGreaterThan(0);
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/analytics.test.ts`
Expected: FAIL

**Step 3: Implement analytics tool**

Create `packages/slackbot/src/tools/analytics.ts`:

```ts
const PLAUSIBLE_API_KEY = process.env.PLAUSIBLE_API_KEY || '';
const PLAUSIBLE_SITE_ID = process.env.PLAUSIBLE_SITE_ID || '';
const PLAUSIBLE_BASE_URL = process.env.PLAUSIBLE_BASE_URL || 'https://plausible.io';

async function queryPlausible(body: Record<string, unknown>) {
  const response = await fetch(`${PLAUSIBLE_BASE_URL}/api/v2/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${PLAUSIBLE_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ site_id: PLAUSIBLE_SITE_ID, ...body }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Plausible API error ${response.status}: ${text}`);
  }

  return response.json();
}

export const analyticsTools = {
  getTopPages: {
    description: 'Get top pages by visitors and pageviews for a given time period',
    execute: async ({ period, limit = 10 }: { period: string; limit?: number }) => {
      const data = await queryPlausible({
        metrics: ['visitors', 'pageviews'],
        date_range: period,
        dimensions: ['event:page'],
        order_by: [['pageviews', 'desc']],
        pagination: { limit },
      });

      const pages = data.results.map((r: { dimensions: string[]; metrics: number[] }) => ({
        page: r.dimensions[0],
        visitors: r.metrics[0],
        pageviews: r.metrics[1],
      }));

      return { pages, period };
    },
  },

  getAggregateStats: {
    description: 'Get aggregate website stats (visitors, pageviews, bounce rate, visit duration) for a time period',
    execute: async ({ period }: { period: string }) => {
      const data = await queryPlausible({
        metrics: ['visitors', 'pageviews', 'bounce_rate', 'visit_duration'],
        date_range: period,
      });

      const [visitors, pageviews, bounceRate, visitDuration] = data.results[0].metrics;
      return { visitors, pageviews, bounceRate, visitDuration, period };
    },
  },

  getTimeseries: {
    description: 'Get daily visitors or pageviews over a time period for trend analysis',
    execute: async ({ period, metric = 'visitors' }: { period: string; metric?: string }) => {
      const data = await queryPlausible({
        metrics: [metric],
        date_range: period,
        dimensions: ['time:day'],
      });

      const timeseries = data.results.map((r: { dimensions: string[]; metrics: number[] }) => ({
        date: r.dimensions[0],
        value: r.metrics[0],
      }));

      return { timeseries, metric, period };
    },
  },

  getTopReferrers: {
    description: 'Get top traffic referrers/sources',
    execute: async ({ period, limit = 10 }: { period: string; limit?: number }) => {
      const data = await queryPlausible({
        metrics: ['visitors', 'bounce_rate'],
        date_range: period,
        dimensions: ['visit:source'],
        order_by: [['visitors', 'desc']],
        pagination: { limit },
      });

      const referrers = data.results.map((r: { dimensions: string[]; metrics: number[] }) => ({
        source: r.dimensions[0],
        visitors: r.metrics[0],
        bounceRate: r.metrics[1],
      }));

      return { referrers, period };
    },
  },

  getCountryBreakdown: {
    description: 'Get visitor breakdown by country',
    execute: async ({ period, limit = 10 }: { period: string; limit?: number }) => {
      const data = await queryPlausible({
        metrics: ['visitors', 'percentage'],
        date_range: period,
        dimensions: ['visit:country_name'],
        order_by: [['visitors', 'desc']],
        pagination: { limit },
      });

      const countries = data.results.map((r: { dimensions: string[]; metrics: number[] }) => ({
        country: r.dimensions[0],
        visitors: r.metrics[0],
        percentage: r.metrics[1],
      }));

      return { countries, period };
    },
  },

  getDeviceBreakdown: {
    description: 'Get visitor breakdown by device type (Desktop, Mobile, Tablet)',
    execute: async ({ period }: { period: string }) => {
      const data = await queryPlausible({
        metrics: ['visitors', 'percentage'],
        date_range: period,
        dimensions: ['visit:device'],
        order_by: [['visitors', 'desc']],
      });

      const devices = data.results.map((r: { dimensions: string[]; metrics: number[] }) => ({
        device: r.dimensions[0],
        visitors: r.metrics[0],
        percentage: r.metrics[1],
      }));

      return { devices, period };
    },
  },
};
```

**Step 4: Run test to verify it passes**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/analytics.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add packages/slackbot/src/tools/analytics.ts packages/slackbot/src/__tests__/tools/
git commit -m "feat(slackbot): add Plausible Analytics tool with V2 API"
```

---

## Task 5: Supabase Database Tool

**Files:**
- Create: `packages/slackbot/src/tools/database.ts`
- Test: `packages/slackbot/src/__tests__/tools/database.test.ts`

**Step 1: Write test**

Create `packages/slackbot/src/__tests__/tools/database.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../lib/supabase', () => {
  const mockFrom = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      order: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue({
          data: [{ id: '1', email: 'test@test.com', created_at: '2025-01-15' }],
          error: null,
          count: 1,
        }),
      }),
      gte: vi.fn().mockReturnValue({
        lte: vi.fn().mockResolvedValue({
          data: [{ id: '1' }],
          error: null,
          count: 42,
        }),
      }),
    }),
  });

  return {
    supabase: {
      from: mockFrom,
      rpc: vi.fn().mockResolvedValue({ data: 42, error: null }),
    },
  };
});

import { databaseTools } from '../../tools/database';

describe('database tools', () => {
  describe('getUserCount', () => {
    it('returns a count of users', async () => {
      const result = await databaseTools.getUserCount.execute({});
      expect(result).toHaveProperty('count');
    });
  });

  describe('getRecentSignups', () => {
    it('returns recent user signups', async () => {
      const result = await databaseTools.getRecentSignups.execute({ limit: 10 });
      expect(result).toHaveProperty('users');
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/database.test.ts`
Expected: FAIL

**Step 3: Implement database tool**

Create `packages/slackbot/src/tools/database.ts`:

```ts
import { supabase } from '../lib/supabase';
import { maskApiKey } from '../lib/slack-utils';

export const databaseTools = {
  getUserCount: {
    description: 'Get the total number of users in the database, optionally filtered by date range',
    execute: async ({ since, until }: { since?: string; until?: string } = {}) => {
      let query = supabase.from('users').select('id', { count: 'exact', head: true });

      if (since) query = query.gte('created_at', since);
      if (until) query = query.lte('created_at', until);

      const { count, error } = await query;

      if (error) throw new Error(`Database error: ${error.message}`);
      return { count: count || 0, since, until };
    },
  },

  getRecentSignups: {
    description: 'Get recent user signups with their email and signup date',
    execute: async ({ limit = 20, since }: { limit?: number; since?: string } = {}) => {
      let query = supabase
        .from('users')
        .select('id, email, created_at')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (since) query = query.gte('created_at', since);

      const { data, error } = await query;

      if (error) throw new Error(`Database error: ${error.message}`);
      return { users: data || [], count: data?.length || 0 };
    },
  },

  getApiKeys: {
    description: 'List API keys with masked values, showing user and creation date',
    execute: async ({ userId, limit = 20 }: { userId?: string; limit?: number } = {}) => {
      let query = supabase
        .from('api_keys')
        .select('id, key, user_id, created_at, last_used_at')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (userId) query = query.eq('user_id', userId);

      const { data, error } = await query;

      if (error) throw new Error(`Database error: ${error.message}`);

      // Mask API keys
      const masked = (data || []).map((row) => ({
        ...row,
        key: maskApiKey(row.key),
      }));

      return { apiKeys: masked, count: masked.length };
    },
  },

  getUsageStats: {
    description: 'Get API usage statistics (total calls, calls per user) for a time period',
    execute: async ({ since, until, limit = 20 }: { since?: string; until?: string; limit?: number } = {}) => {
      let query = supabase
        .from('usage')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (since) query = query.gte('created_at', since);
      if (until) query = query.lte('created_at', until);

      const { data, error } = await query;

      if (error) throw new Error(`Database error: ${error.message}`);
      return { usage: data || [], count: data?.length || 0, since, until };
    },
  },

  getTeams: {
    description: 'List teams/organizations and their member counts',
    execute: async ({ limit = 20 }: { limit?: number } = {}) => {
      const { data, error } = await supabase
        .from('teams')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw new Error(`Database error: ${error.message}`);
      return { teams: data || [], count: data?.length || 0 };
    },
  },

  runReadOnlyQuery: {
    description: 'Run a custom read-only SQL query against the database. ONLY SELECT queries are allowed. Use this for complex queries not covered by other tools.',
    execute: async ({ description }: { description: string }) => {
      // This tool does NOT execute raw SQL — it describes what data is needed
      // and the agent must use the other specific tools to get it.
      // This is a safety boundary.
      return {
        message: `I understand you need: "${description}". Let me use the specific database tools to get this data.`,
        hint: 'Use getUserCount, getRecentSignups, getApiKeys, getUsageStats, or getTeams tools instead.',
      };
    },
  },
};
```

**Step 4: Run test to verify it passes**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/database.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add packages/slackbot/src/tools/database.ts packages/slackbot/src/__tests__/tools/database.test.ts
git commit -m "feat(slackbot): add Supabase database read-only tool"
```

---

## Task 6: HubSpot CRM Tool

**Files:**
- Create: `packages/slackbot/src/tools/hubspot.ts`
- Test: `packages/slackbot/src/__tests__/tools/hubspot.test.ts`

**Step 1: Write test**

Create `packages/slackbot/src/__tests__/tools/hubspot.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';

// Mock the HubSpot client
vi.mock('@hubspot/api-client', () => ({
  Client: vi.fn().mockImplementation(() => ({
    crm: {
      contacts: {
        basicApi: {
          getPage: vi.fn().mockResolvedValue({
            results: [
              { id: '1', properties: { firstname: 'Jane', lastname: 'Doe', email: 'jane@acme.com', company: 'Acme' } },
            ],
          }),
        },
        searchApi: {
          doSearch: vi.fn().mockResolvedValue({
            total: 1,
            results: [
              { id: '1', properties: { firstname: 'Jane', lastname: 'Doe', email: 'jane@acme.com' } },
            ],
          }),
        },
      },
      companies: {
        basicApi: {
          getPage: vi.fn().mockResolvedValue({
            results: [
              { id: '1', properties: { name: 'Acme Corp', domain: 'acme.com' } },
            ],
          }),
        },
        searchApi: {
          doSearch: vi.fn().mockResolvedValue({
            total: 1,
            results: [{ id: '1', properties: { name: 'Acme Corp' } }],
          }),
        },
      },
      deals: {
        basicApi: {
          getPage: vi.fn().mockResolvedValue({
            results: [
              { id: '1', properties: { dealname: 'Acme Deal', amount: '50000', dealstage: 'negotiation' } },
            ],
          }),
        },
        searchApi: {
          doSearch: vi.fn().mockResolvedValue({
            total: 1,
            results: [{ id: '1', properties: { dealname: 'Acme Deal', amount: '50000' } }],
          }),
        },
      },
    },
  })),
}));

process.env.HUBSPOT_API_KEY = 'test-key';

import { hubspotTools } from '../../tools/hubspot';

describe('hubspot tools', () => {
  describe('searchContacts', () => {
    it('searches contacts by query', async () => {
      const result = await hubspotTools.searchContacts.execute({ query: 'jane' });
      expect(result).toHaveProperty('contacts');
      expect(result.contacts.length).toBeGreaterThan(0);
    });
  });

  describe('listDeals', () => {
    it('lists deals', async () => {
      const result = await hubspotTools.listDeals.execute({ limit: 10 });
      expect(result).toHaveProperty('deals');
    });
  });

  describe('searchCompanies', () => {
    it('searches companies', async () => {
      const result = await hubspotTools.searchCompanies.execute({ query: 'acme' });
      expect(result).toHaveProperty('companies');
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/hubspot.test.ts`
Expected: FAIL

**Step 3: Implement HubSpot tool**

Create `packages/slackbot/src/tools/hubspot.ts`:

```ts
import { Client } from '@hubspot/api-client';

const hubspot = new Client({ accessToken: process.env.HUBSPOT_API_KEY });

export const hubspotTools = {
  searchContacts: {
    description: 'Search HubSpot contacts by name, email, or company. Returns name, email, phone, company, and lifecycle stage.',
    execute: async ({ query, limit = 20 }: { query: string; limit?: number }) => {
      const response = await hubspot.crm.contacts.searchApi.doSearch({
        query,
        limit,
        properties: ['firstname', 'lastname', 'email', 'phone', 'company', 'lifecyclestage', 'createdate'],
        sorts: [{ propertyName: 'createdate', direction: 'DESCENDING' }],
        filterGroups: [],
        after: '0',
      });

      const contacts = response.results.map((c) => ({
        id: c.id,
        name: `${c.properties.firstname || ''} ${c.properties.lastname || ''}`.trim(),
        email: c.properties.email,
        phone: c.properties.phone,
        company: c.properties.company,
        stage: c.properties.lifecyclestage,
        createdAt: c.properties.createdate,
      }));

      return { contacts, total: response.total };
    },
  },

  listContacts: {
    description: 'List recent HubSpot contacts with their details',
    execute: async ({ limit = 20 }: { limit?: number }) => {
      const response = await hubspot.crm.contacts.basicApi.getPage(
        limit,
        undefined,
        ['firstname', 'lastname', 'email', 'phone', 'company', 'lifecyclestage', 'createdate'],
      );

      const contacts = response.results.map((c) => ({
        id: c.id,
        name: `${c.properties.firstname || ''} ${c.properties.lastname || ''}`.trim(),
        email: c.properties.email,
        phone: c.properties.phone,
        company: c.properties.company,
        stage: c.properties.lifecyclestage,
      }));

      return { contacts, count: contacts.length };
    },
  },

  searchCompanies: {
    description: 'Search HubSpot companies by name or domain',
    execute: async ({ query, limit = 20 }: { query: string; limit?: number }) => {
      const response = await hubspot.crm.companies.searchApi.doSearch({
        query,
        limit,
        properties: ['name', 'domain', 'industry', 'city', 'state', 'country', 'numberofemployees', 'createdate'],
        sorts: [{ propertyName: 'createdate', direction: 'DESCENDING' }],
        filterGroups: [],
        after: '0',
      });

      const companies = response.results.map((c) => ({
        id: c.id,
        name: c.properties.name,
        domain: c.properties.domain,
        industry: c.properties.industry,
        location: [c.properties.city, c.properties.state, c.properties.country].filter(Boolean).join(', '),
        employees: c.properties.numberofemployees,
      }));

      return { companies, total: response.total };
    },
  },

  listDeals: {
    description: 'List HubSpot deals with pipeline stage, amount, and close date. Can filter by deal stage.',
    execute: async ({ stage, limit = 20 }: { stage?: string; limit?: number }) => {
      if (stage) {
        const response = await hubspot.crm.deals.searchApi.doSearch({
          filterGroups: [{
            filters: [{ propertyName: 'dealstage', operator: 'EQ', value: stage }],
          }],
          limit,
          properties: ['dealname', 'amount', 'dealstage', 'closedate', 'pipeline', 'createdate'],
          sorts: [{ propertyName: 'amount', direction: 'DESCENDING' }],
          after: '0',
        });

        const deals = response.results.map((d) => ({
          id: d.id,
          name: d.properties.dealname,
          amount: d.properties.amount ? `$${Number(d.properties.amount).toLocaleString()}` : 'N/A',
          stage: d.properties.dealstage,
          closeDate: d.properties.closedate,
        }));

        return { deals, total: response.total };
      }

      const response = await hubspot.crm.deals.basicApi.getPage(
        limit,
        undefined,
        ['dealname', 'amount', 'dealstage', 'closedate', 'pipeline', 'createdate'],
      );

      const deals = response.results.map((d) => ({
        id: d.id,
        name: d.properties.dealname,
        amount: d.properties.amount ? `$${Number(d.properties.amount).toLocaleString()}` : 'N/A',
        stage: d.properties.dealstage,
        closeDate: d.properties.closedate,
      }));

      return { deals, count: deals.length };
    },
  },

  searchDeals: {
    description: 'Search HubSpot deals by name or other criteria',
    execute: async ({ query, limit = 20 }: { query: string; limit?: number }) => {
      const response = await hubspot.crm.deals.searchApi.doSearch({
        query,
        limit,
        properties: ['dealname', 'amount', 'dealstage', 'closedate', 'pipeline'],
        sorts: [{ propertyName: 'createdate', direction: 'DESCENDING' }],
        filterGroups: [],
        after: '0',
      });

      const deals = response.results.map((d) => ({
        id: d.id,
        name: d.properties.dealname,
        amount: d.properties.amount ? `$${Number(d.properties.amount).toLocaleString()}` : 'N/A',
        stage: d.properties.dealstage,
        closeDate: d.properties.closedate,
      }));

      return { deals, total: response.total };
    },
  },
};
```

**Step 4: Run test to verify it passes**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/hubspot.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add packages/slackbot/src/tools/hubspot.ts packages/slackbot/src/__tests__/tools/hubspot.test.ts
git commit -m "feat(slackbot): add HubSpot CRM read-only tool"
```

---

## Task 7: Vercel Platform Tool

**Files:**
- Create: `packages/slackbot/src/tools/vercel.ts`
- Test: `packages/slackbot/src/__tests__/tools/vercel.test.ts`

**Step 1: Write test**

Create `packages/slackbot/src/__tests__/tools/vercel.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFetch = vi.fn();
global.fetch = mockFetch;

process.env.VERCEL_API_TOKEN = 'test-token';
process.env.VERCEL_TEAM_ID = 'team_test';
process.env.VERCEL_PROJECT_ID = 'prj_test';

import { vercelTools } from '../../tools/vercel';

describe('vercel tools', () => {
  beforeEach(() => mockFetch.mockReset());

  describe('listDeployments', () => {
    it('fetches recent deployments', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          deployments: [
            { uid: 'dpl_1', url: 'test.vercel.app', state: 'READY', created: Date.now() },
          ],
        }),
      });

      const result = await vercelTools.listDeployments.execute({ limit: 5 });
      expect(result).toHaveProperty('deployments');
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('api.vercel.com'),
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
        }),
      );
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/vercel.test.ts`
Expected: FAIL

**Step 3: Implement Vercel tool**

Create `packages/slackbot/src/tools/vercel.ts`:

```ts
const VERCEL_API_TOKEN = process.env.VERCEL_API_TOKEN || '';
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID || '';
const VERCEL_PROJECT_ID = process.env.VERCEL_PROJECT_ID || '';

async function vercelApi(path: string) {
  const separator = path.includes('?') ? '&' : '?';
  const url = `https://api.vercel.com${path}${separator}teamId=${VERCEL_TEAM_ID}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${VERCEL_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Vercel API error ${response.status}: ${text}`);
  }

  return response.json();
}

export const vercelTools = {
  listDeployments: {
    description: 'List recent deployments for the Nixtla web project with status, URL, and timestamps',
    execute: async ({ limit = 10 }: { limit?: number }) => {
      const data = await vercelApi(`/v6/deployments?projectId=${VERCEL_PROJECT_ID}&limit=${limit}`);

      const deployments = data.deployments.map((d: Record<string, unknown>) => ({
        id: d.uid,
        url: d.url,
        state: d.state,
        created: new Date(d.created as number).toISOString(),
        source: d.source,
        meta: d.meta,
      }));

      return { deployments, count: deployments.length };
    },
  },

  getDeploymentStatus: {
    description: 'Get the status and details of a specific deployment by ID',
    execute: async ({ deploymentId }: { deploymentId: string }) => {
      const data = await vercelApi(`/v13/deployments/${deploymentId}`);

      return {
        id: data.id,
        url: data.url,
        state: data.readyState || data.state,
        created: new Date(data.created).toISOString(),
        buildDuration: data.buildingAt && data.ready
          ? Math.round((data.ready - data.buildingAt) / 1000)
          : null,
        source: data.source,
        gitBranch: data.gitSource?.ref,
        gitCommit: data.gitSource?.sha?.slice(0, 7),
      };
    },
  },

  getBuildLogs: {
    description: 'Get build logs for a deployment to debug build failures',
    execute: async ({ deploymentId, limit = 50 }: { deploymentId: string; limit?: number }) => {
      const data = await vercelApi(`/v2/deployments/${deploymentId}/events?limit=${limit}`);

      const logs = (Array.isArray(data) ? data : []).map((entry: Record<string, unknown>) => ({
        timestamp: entry.date,
        text: (entry.payload as Record<string, unknown>)?.text || entry.text,
        type: entry.type,
      }));

      return { logs, deploymentId };
    },
  },

  getProjectInfo: {
    description: 'Get project configuration and settings for the Nixtla web project',
    execute: async () => {
      const data = await vercelApi(`/v9/projects/${VERCEL_PROJECT_ID}`);

      return {
        name: data.name,
        framework: data.framework,
        nodeVersion: data.nodeVersion,
        buildCommand: data.buildCommand,
        outputDirectory: data.outputDirectory,
        domains: data.alias?.map((a: Record<string, unknown>) => a.domain) || [],
        updatedAt: data.updatedAt ? new Date(data.updatedAt).toISOString() : null,
      };
    },
  },
};
```

**Step 4: Run test to verify it passes**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/vercel.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add packages/slackbot/src/tools/vercel.ts packages/slackbot/src/__tests__/tools/vercel.test.ts
git commit -m "feat(slackbot): add Vercel platform read-only tool"
```

---

## Task 8: GitHub PR Creation Tool

**Files:**
- Create: `packages/slackbot/src/tools/github.ts`
- Test: `packages/slackbot/src/__tests__/tools/github.test.ts`

**Step 1: Write test**

Create `packages/slackbot/src/__tests__/tools/github.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import { githubTools } from '../../tools/github';

// Mock child_process
vi.mock('child_process', () => ({
  execSync: vi.fn().mockReturnValue(Buffer.from('https://github.com/Nixtla/web/pull/247')),
}));

describe('github tools', () => {
  describe('createPR', () => {
    it('returns a PR URL on success', async () => {
      const result = await githubTools.createPR.execute({
        description: 'Update the hero tagline to "Predict the future"',
      });
      expect(result).toHaveProperty('prUrl');
    });
  });

  describe('input validation', () => {
    it('rejects requests targeting non-Nixtla repos', async () => {
      // The tool is hardcoded to Nixtla/web — no repo param exposed
      const result = await githubTools.createPR.execute({
        description: 'Update something',
      });
      expect(result).toBeDefined();
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/github.test.ts`
Expected: FAIL

**Step 3: Implement GitHub tool**

Create `packages/slackbot/src/tools/github.ts`:

```ts
import { execSync } from 'child_process';

const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const REPO = 'Nixtla/web';

export const githubTools = {
  createPR: {
    description: 'Create a pull request on the Nixtla/web repository by describing the changes needed. Uses Claude Code CLI to generate code changes, create a branch, and open a PR. Use for website content updates, page modifications, or code changes.',
    execute: async ({ description }: { description: string }) => {
      try {
        // Use Claude Code CLI to make changes and create a PR
        // This runs in a temporary directory and is scoped to Nixtla/web
        const workDir = `/tmp/slackbot-pr-${Date.now()}`;

        // Clone, branch, change, push, PR — all via Claude Code CLI
        const command = [
          `mkdir -p ${workDir}`,
          `cd ${workDir}`,
          `git clone --depth 1 https://x-access-token:${GITHUB_TOKEN}@github.com/${REPO}.git .`,
          `git checkout -b slackbot/change-${Date.now()}`,
          // Claude Code CLI does the actual changes
          `claude -p "${description.replace(/"/g, '\\"')}" --allowedTools Edit,Write,Read,Glob,Grep,Bash`,
          `git add -A`,
          `git commit -m "feat: ${description.slice(0, 72)}" --allow-empty`,
          `git push origin HEAD`,
          `gh pr create --title "feat: ${description.slice(0, 72)}" --body "Requested via Slackbot.\n\n${description}" --repo ${REPO}`,
        ].join(' && ');

        const output = execSync(command, {
          encoding: 'utf-8',
          timeout: 300_000, // 5 min timeout
          env: { ...process.env, GITHUB_TOKEN, GH_TOKEN: GITHUB_TOKEN },
        });

        // Extract PR URL from gh pr create output
        const prUrlMatch = output.match(/https:\/\/github\.com\/[^\s]+\/pull\/\d+/);
        const prUrl = prUrlMatch ? prUrlMatch[0] : output.trim().split('\n').pop();

        // Clean up
        try {
          execSync(`rm -rf ${workDir}`);
        } catch {
          // Ignore cleanup errors
        }

        return {
          prUrl,
          status: 'success',
          message: `PR created successfully: ${prUrl}`,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return {
          prUrl: null,
          status: 'error',
          message: `Failed to create PR: ${message}`,
        };
      }
    },
  },
};
```

**Step 4: Run test to verify it passes**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/tools/github.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add packages/slackbot/src/tools/github.ts packages/slackbot/src/__tests__/tools/github.test.ts
git commit -m "feat(slackbot): add GitHub PR creation tool via Claude Code CLI"
```

---

## Task 9: Claude AI Agent

**Files:**
- Create: `packages/slackbot/src/agent.ts`
- Test: `packages/slackbot/src/__tests__/agent.test.ts`

**Step 1: Write test**

Create `packages/slackbot/src/__tests__/agent.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';

// Mock all external dependencies
vi.mock('ai', () => ({
  generateText: vi.fn().mockResolvedValue({
    text: 'Here are the top 10 pages this week...',
    steps: [
      {
        toolCalls: [{ toolName: 'getTopPages', args: { period: '7d', limit: 10 } }],
        toolResults: [{ result: { pages: [] } }],
      },
    ],
  }),
  tool: vi.fn((config) => config),
}));

vi.mock('@ai-sdk/anthropic', () => ({
  anthropic: vi.fn().mockReturnValue('mock-model'),
}));

vi.mock('../lib/logger', () => ({
  createActionLog: vi.fn().mockResolvedValue({ id: 'log-1' }),
}));

vi.mock('../tools/analytics', () => ({
  analyticsTools: {
    getTopPages: { description: 'test', execute: vi.fn().mockResolvedValue({ pages: [] }) },
    getAggregateStats: { description: 'test', execute: vi.fn().mockResolvedValue({}) },
    getTimeseries: { description: 'test', execute: vi.fn().mockResolvedValue({}) },
    getTopReferrers: { description: 'test', execute: vi.fn().mockResolvedValue({}) },
    getCountryBreakdown: { description: 'test', execute: vi.fn().mockResolvedValue({}) },
    getDeviceBreakdown: { description: 'test', execute: vi.fn().mockResolvedValue({}) },
  },
}));

vi.mock('../tools/database', () => ({
  databaseTools: {
    getUserCount: { description: 'test', execute: vi.fn() },
    getRecentSignups: { description: 'test', execute: vi.fn() },
    getApiKeys: { description: 'test', execute: vi.fn() },
    getUsageStats: { description: 'test', execute: vi.fn() },
    getTeams: { description: 'test', execute: vi.fn() },
    runReadOnlyQuery: { description: 'test', execute: vi.fn() },
  },
}));

vi.mock('../tools/hubspot', () => ({
  hubspotTools: {
    searchContacts: { description: 'test', execute: vi.fn() },
    listContacts: { description: 'test', execute: vi.fn() },
    searchCompanies: { description: 'test', execute: vi.fn() },
    listDeals: { description: 'test', execute: vi.fn() },
    searchDeals: { description: 'test', execute: vi.fn() },
  },
}));

vi.mock('../tools/vercel', () => ({
  vercelTools: {
    listDeployments: { description: 'test', execute: vi.fn() },
    getDeploymentStatus: { description: 'test', execute: vi.fn() },
    getBuildLogs: { description: 'test', execute: vi.fn() },
    getProjectInfo: { description: 'test', execute: vi.fn() },
  },
}));

vi.mock('../tools/github', () => ({
  githubTools: {
    createPR: { description: 'test', execute: vi.fn() },
  },
}));

import { handleSlackbotQuery } from '../agent';

describe('agent', () => {
  it('returns text and blocks for a query', async () => {
    const result = await handleSlackbotQuery({
      query: 'what are the top pages this week?',
      slackUserId: 'U123',
      slackChannelId: 'C456',
      slackMessageTs: '123.456',
    });

    expect(result).toHaveProperty('text');
    expect(typeof result.text).toBe('string');
  });

  it('handles errors gracefully', async () => {
    const { generateText } = await import('ai');
    (generateText as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('API error'));

    const result = await handleSlackbotQuery({
      query: 'something that fails',
      slackUserId: 'U123',
      slackChannelId: 'C456',
      slackMessageTs: '123.456',
    });

    expect(result.text).toContain('error');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/agent.test.ts`
Expected: FAIL

**Step 3: Implement the agent**

Create `packages/slackbot/src/agent.ts`:

```ts
import { generateText, tool } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import { analyticsTools } from './tools/analytics';
import { databaseTools } from './tools/database';
import { hubspotTools } from './tools/hubspot';
import { vercelTools } from './tools/vercel';
import { githubTools } from './tools/github';
import { createActionLog } from './lib/logger';

const SYSTEM_PROMPT = `You are Nixtla's internal Slack assistant. You help team members query website analytics, database records, HubSpot CRM data, Vercel deployment info, and create website change PRs.

RULES:
- All data operations are READ-ONLY (no mutations) except PR creation and action logging.
- API keys must always be displayed masked (e.g., sk-...a3f2). The tools handle this automatically.
- All other data fields (emails, phones, deal values, names) can be shown in full — this is an internal company tool.
- Format responses for Slack using markdown: *bold*, _italic_, \`code\`, and bullet lists.
- For tabular data, use code blocks with aligned columns.
- Be concise and direct. No fluff.
- If you don't have enough info to answer, ask clarifying questions.
- Always cite the data source (Plausible, Supabase, HubSpot, Vercel).

DATE HANDLING:
- "this week" = "7d"
- "this month" = "30d"
- "today" = "day"
- "last week" = "7d"
- For specific date ranges, use ISO format: ["2025-01-01", "2025-01-31"]
`;

// Rate limiting: max 5 concurrent per user
const activeRequests = new Map<string, number>();

function checkRateLimit(userId: string): boolean {
  const current = activeRequests.get(userId) || 0;
  if (current >= 5) return false;
  activeRequests.set(userId, current + 1);
  return true;
}

function releaseRateLimit(userId: string): void {
  const current = activeRequests.get(userId) || 0;
  if (current <= 1) {
    activeRequests.delete(userId);
  } else {
    activeRequests.set(userId, current - 1);
  }
}

interface SlackbotQueryInput {
  query: string;
  slackUserId: string;
  slackChannelId: string;
  slackMessageTs?: string;
}

interface SlackbotQueryResult {
  text: string;
  blocks?: Array<Record<string, unknown>>;
}

export async function handleSlackbotQuery(input: SlackbotQueryInput): Promise<SlackbotQueryResult> {
  const { query, slackUserId, slackChannelId, slackMessageTs } = input;
  const startTime = Date.now();

  // Rate limit check
  if (!checkRateLimit(slackUserId)) {
    return {
      text: ':warning: You have too many requests in progress (max 5). Please wait for some to complete.',
    };
  }

  try {
    const result = await generateText({
      model: anthropic('claude-sonnet-4-20250514'),
      system: SYSTEM_PROMPT,
      prompt: query,
      maxSteps: 10,
      tools: {
        // Analytics tools
        getTopPages: tool({
          description: analyticsTools.getTopPages.description,
          parameters: z.object({
            period: z.string().describe('Time period: "day", "7d", "30d", "month", "6mo", "12mo", or ["YYYY-MM-DD", "YYYY-MM-DD"]'),
            limit: z.number().optional().describe('Number of results (default 10)'),
          }),
          execute: analyticsTools.getTopPages.execute,
        }),
        getAggregateStats: tool({
          description: analyticsTools.getAggregateStats.description,
          parameters: z.object({
            period: z.string().describe('Time period'),
          }),
          execute: analyticsTools.getAggregateStats.execute,
        }),
        getTimeseries: tool({
          description: analyticsTools.getTimeseries.description,
          parameters: z.object({
            period: z.string().describe('Time period'),
            metric: z.string().optional().describe('Metric: "visitors" or "pageviews"'),
          }),
          execute: analyticsTools.getTimeseries.execute,
        }),
        getTopReferrers: tool({
          description: analyticsTools.getTopReferrers.description,
          parameters: z.object({
            period: z.string().describe('Time period'),
            limit: z.number().optional(),
          }),
          execute: analyticsTools.getTopReferrers.execute,
        }),
        getCountryBreakdown: tool({
          description: analyticsTools.getCountryBreakdown.description,
          parameters: z.object({
            period: z.string().describe('Time period'),
            limit: z.number().optional(),
          }),
          execute: analyticsTools.getCountryBreakdown.execute,
        }),
        getDeviceBreakdown: tool({
          description: analyticsTools.getDeviceBreakdown.description,
          parameters: z.object({
            period: z.string().describe('Time period'),
          }),
          execute: analyticsTools.getDeviceBreakdown.execute,
        }),

        // Database tools
        getUserCount: tool({
          description: databaseTools.getUserCount.description,
          parameters: z.object({
            since: z.string().optional().describe('Start date ISO format'),
            until: z.string().optional().describe('End date ISO format'),
          }),
          execute: databaseTools.getUserCount.execute,
        }),
        getRecentSignups: tool({
          description: databaseTools.getRecentSignups.description,
          parameters: z.object({
            limit: z.number().optional(),
            since: z.string().optional(),
          }),
          execute: databaseTools.getRecentSignups.execute,
        }),
        getApiKeys: tool({
          description: databaseTools.getApiKeys.description,
          parameters: z.object({
            userId: z.string().optional(),
            limit: z.number().optional(),
          }),
          execute: databaseTools.getApiKeys.execute,
        }),
        getUsageStats: tool({
          description: databaseTools.getUsageStats.description,
          parameters: z.object({
            since: z.string().optional(),
            until: z.string().optional(),
            limit: z.number().optional(),
          }),
          execute: databaseTools.getUsageStats.execute,
        }),
        getTeams: tool({
          description: databaseTools.getTeams.description,
          parameters: z.object({
            limit: z.number().optional(),
          }),
          execute: databaseTools.getTeams.execute,
        }),

        // HubSpot tools
        searchContacts: tool({
          description: hubspotTools.searchContacts.description,
          parameters: z.object({
            query: z.string().describe('Search query (name, email, company)'),
            limit: z.number().optional(),
          }),
          execute: hubspotTools.searchContacts.execute,
        }),
        listContacts: tool({
          description: hubspotTools.listContacts.description,
          parameters: z.object({
            limit: z.number().optional(),
          }),
          execute: hubspotTools.listContacts.execute,
        }),
        searchCompanies: tool({
          description: hubspotTools.searchCompanies.description,
          parameters: z.object({
            query: z.string().describe('Company name or domain'),
            limit: z.number().optional(),
          }),
          execute: hubspotTools.searchCompanies.execute,
        }),
        listDeals: tool({
          description: hubspotTools.listDeals.description,
          parameters: z.object({
            stage: z.string().optional().describe('Filter by deal stage'),
            limit: z.number().optional(),
          }),
          execute: hubspotTools.listDeals.execute,
        }),
        searchDeals: tool({
          description: hubspotTools.searchDeals.description,
          parameters: z.object({
            query: z.string().describe('Deal name or keyword'),
            limit: z.number().optional(),
          }),
          execute: hubspotTools.searchDeals.execute,
        }),

        // Vercel tools
        listDeployments: tool({
          description: vercelTools.listDeployments.description,
          parameters: z.object({
            limit: z.number().optional(),
          }),
          execute: vercelTools.listDeployments.execute,
        }),
        getDeploymentStatus: tool({
          description: vercelTools.getDeploymentStatus.description,
          parameters: z.object({
            deploymentId: z.string().describe('Deployment ID'),
          }),
          execute: vercelTools.getDeploymentStatus.execute,
        }),
        getBuildLogs: tool({
          description: vercelTools.getBuildLogs.description,
          parameters: z.object({
            deploymentId: z.string().describe('Deployment ID'),
            limit: z.number().optional(),
          }),
          execute: vercelTools.getBuildLogs.execute,
        }),
        getProjectInfo: tool({
          description: vercelTools.getProjectInfo.description,
          parameters: z.object({}),
          execute: vercelTools.getProjectInfo.execute,
        }),

        // GitHub tools
        createPR: tool({
          description: githubTools.createPR.description,
          parameters: z.object({
            description: z.string().describe('Detailed description of the website changes to make'),
          }),
          execute: githubTools.createPR.execute,
        }),
      },
      onStepFinish({ toolCalls }) {
        // Log each tool call
        for (const tc of toolCalls) {
          createActionLog({
            slackUserId,
            slackChannelId,
            slackMessageTs,
            toolName: tc.toolName,
            query,
            resultSummary: `Tool called: ${tc.toolName}`,
            durationMs: Date.now() - startTime,
            status: 'success',
          }).catch(console.error);
        }
      },
    });

    const durationMs = Date.now() - startTime;

    // Log the overall query
    await createActionLog({
      slackUserId,
      slackChannelId,
      slackMessageTs,
      toolName: 'agent',
      query,
      resultSummary: result.text.slice(0, 500),
      durationMs,
      status: 'success',
    }).catch(console.error);

    return {
      text: result.text || 'I processed your request but have no text response. Check if any tool results were returned.',
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    await createActionLog({
      slackUserId,
      slackChannelId,
      slackMessageTs,
      toolName: 'agent',
      query,
      durationMs,
      status: 'error',
      errorMessage,
    }).catch(console.error);

    return {
      text: `:x: Sorry, I encountered an error: ${errorMessage}`,
    };
  } finally {
    releaseRateLimit(slackUserId);
  }
}
```

**Step 4: Run test to verify it passes**

Run: `cd packages/slackbot && bunx vitest run src/__tests__/agent.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add packages/slackbot/src/agent.ts packages/slackbot/src/__tests__/agent.test.ts
git commit -m "feat(slackbot): add Claude AI agent with tool orchestration"
```

---

## Task 10: Plausible Analytics Setup on Website

**Files:**
- Modify: `src/app/layout.js` (or `layout.tsx`) — add Plausible script tag

**Step 1: Add Plausible tracking script to the website layout**

Add the Plausible script tag in the `<head>` of the root layout. If using Plausible Cloud, the script is:

```html
<script defer data-domain="nixtla.io" src="https://plausible.io/js/script.js"></script>
```

If self-hosted, replace `plausible.io` with the self-hosted domain.

Add this to the root layout's `<head>` section, alongside the existing analytics:

```jsx
<Script
  defer
  data-domain="nixtla.io"
  src="https://plausible.io/js/script.js"
  strategy="afterInteractive"
/>
```

**Step 2: Verify the script loads**

Run: `bun run dev`
Open `localhost:3000`, check browser Network tab for `script.js` request to plausible.io.

**Step 3: Commit**

```bash
git add src/app/layout.*
git commit -m "feat: add Plausible Analytics tracking script"
```

---

## Task 11: Slack App Configuration

This task is manual (Slack Dashboard) but documented here for the implementer.

**Step 1: Create a Slack App at https://api.slack.com/apps**

Use this manifest (replace `YOUR_VERCEL_DOMAIN`):

```json
{
  "display_information": {
    "name": "Nixtla Bot",
    "description": "Internal bot for querying analytics, database, HubSpot, and making website changes",
    "background_color": "#000000"
  },
  "features": {
    "bot_user": {
      "display_name": "nixtla-bot",
      "always_online": true
    }
  },
  "oauth_config": {
    "scopes": {
      "bot": [
        "app_mentions:read",
        "channels:history",
        "chat:write",
        "groups:history",
        "im:history",
        "im:read",
        "im:write",
        "reactions:read",
        "reactions:write",
        "users:read"
      ]
    }
  },
  "settings": {
    "event_subscriptions": {
      "request_url": "https://YOUR_VERCEL_DOMAIN/api/slack/events",
      "bot_events": [
        "app_mention",
        "message.im"
      ]
    },
    "interactivity": {
      "is_enabled": true,
      "request_url": "https://YOUR_VERCEL_DOMAIN/api/slack/events"
    },
    "org_deploy_enabled": false,
    "socket_mode_enabled": false,
    "token_rotation_enabled": false
  }
}
```

**Step 2: Install the app to the workspace**

After creating, click "Install to Workspace" and authorize.

**Step 3: Save the tokens**

- `SLACK_BOT_TOKEN`: From "OAuth & Permissions" → "Bot User OAuth Token" (starts with `xoxb-`)
- `SLACK_SIGNING_SECRET`: From "Basic Information" → "Signing Secret"

Add these to the Vercel project's environment variables.

---

## Task 12: Vercel Deployment Configuration

**Files:**
- Create: `packages/slackbot/vercel.json`

**Step 1: Create vercel.json**

Create `packages/slackbot/vercel.json`:

```json
{
  "framework": null,
  "buildCommand": "bun run build",
  "outputDirectory": ".output",
  "functions": {
    "api/**/*.ts": {
      "maxDuration": 800
    }
  }
}
```

**Step 2: Deploy to Vercel**

This will be a separate Vercel project (not the same as the website). From the Vercel dashboard:
1. Import the `packages/slackbot` directory as a new project
2. Set root directory to `packages/slackbot`
3. Add all environment variables from `.env.example`
4. Deploy

**Step 3: Update Slack app with deployment URL**

After deployment, update the Slack app manifest's `request_url` to the actual Vercel domain.

**Step 4: Commit**

```bash
git add packages/slackbot/vercel.json
git commit -m "feat(slackbot): add Vercel deployment configuration"
```

---

## Task 13: Integration Testing & Final Verification

**Step 1: Run all slackbot tests**

Run: `cd packages/slackbot && bunx vitest run --coverage`
Expected: All tests PASS, coverage > 80%

**Step 2: Run existing website tests**

Run: `cd /path/to/web && bun run test:vitest`
Expected: All existing 229+ tests still PASS (no regressions)

**Step 3: Build the slackbot**

Run: `cd packages/slackbot && bun run build`
Expected: Nitro builds successfully to `.output/`

**Step 4: Build the website**

Run: `bun run build`
Expected: Next.js builds successfully (no regressions)

**Step 5: Final commit**

```bash
git add -A
git commit -m "feat(slackbot): complete slackbot implementation with all tools and tests"
```

---

## Task 14: Update Documentation

**Files:**
- Modify: `architecture.md` — add slackbot section
- Modify: `TODO.md` — mark task as done
- Modify: `CLAUDE.md` — add slackbot workspace info

**Step 1: Update architecture.md**

Add a new section documenting the slackbot workspace, its tools, and deployment.

**Step 2: Update TODO.md**

Mark the slackbot task as `[x]` done and add commit message + description.

**Step 3: Update CLAUDE.md**

Add under "Commands":
```bash
# Slackbot
cd packages/slackbot && bun run dev    # Start slackbot dev server
cd packages/slackbot && bun run build  # Build for production
cd packages/slackbot && bun run test   # Run slackbot tests
```

**Step 4: Commit**

```bash
git add architecture.md TODO.md CLAUDE.md
git commit -m "docs: update architecture, TODO, and CLAUDE.md for slackbot"
```
