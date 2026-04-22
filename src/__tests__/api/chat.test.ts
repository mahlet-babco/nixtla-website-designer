import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ---------- Vercel Sandbox mock ----------
const mockSandboxTransformData = vi.fn();
const mockSandboxRunCode = vi.fn();

vi.mock("@/shared/lib/vercel-sandbox", () => ({
  sandboxTransformData: (...args: unknown[]) => mockSandboxTransformData(...args),
  sandboxRunCode: (...args: unknown[]) => mockSandboxRunCode(...args),
}));

// ---------- Supabase mock state ----------
const mockGetAuthenticatedUser = vi.fn();

// Service client chain: service.from(table).select(...).eq(...).single()
// We need three separate query chains for users, users_teams, and keys tables.
const mockUsersSingle = vi.fn();
const mockUsersEq = vi.fn(() => ({ single: mockUsersSingle }));
const mockUsersSelect = vi.fn(() => ({ eq: mockUsersEq }));

const mockTeamsSingle = vi.fn();
const mockTeamsLimit = vi.fn(() => ({ single: mockTeamsSingle }));
const mockTeamsEq = vi.fn(() => ({ limit: mockTeamsLimit }));
const mockTeamsSelect = vi.fn(() => ({ eq: mockTeamsEq }));

const mockKeysSingle = vi.fn();
const mockKeysEq2 = vi.fn(() => ({ single: mockKeysSingle }));
const mockKeysEq1 = vi.fn(() => ({ eq: mockKeysEq2 }));
const mockKeysSelect = vi.fn(() => ({ eq: mockKeysEq1 }));

const mockServiceFrom = vi.fn((table: string) => {
  if (table === "users") return { select: mockUsersSelect };
  if (table === "users_teams") return { select: mockTeamsSelect };
  if (table === "keys") return { select: mockKeysSelect };
  return {};
});
const mockServiceClient = { from: mockServiceFrom };

vi.mock("@/shared/lib/supabase/server", () => ({
  getAuthenticatedUser: (...args: unknown[]) => mockGetAuthenticatedUser(...args),
  createServiceClient: () => mockServiceClient,
}));

// ---------- AI SDK mock — capture streamText params ----------
let capturedStreamTextParams: Record<string, unknown> | null = null;

vi.mock("ai", () => ({
  streamText: vi.fn((params: Record<string, unknown>) => {
    capturedStreamTextParams = params;
    return { toUIMessageStreamResponse: () => new Response("{}", { status: 200 }) };
  }),
  tool: vi.fn((config: unknown) => config),
  stepCountIs: vi.fn(() => () => false),
  convertToModelMessages: vi.fn((messages: unknown) => messages ?? []),
}));

vi.mock("@ai-sdk/anthropic", () => ({
  anthropic: vi.fn(() => "mocked-anthropic-model"),
}));

// ---------- helpers ----------
function setupSuccessfulAuth() {
  mockGetAuthenticatedUser.mockResolvedValue({
    id: "auth-user-1",
    email: "ada@nixtla.io",
  });
  mockUsersSingle.mockResolvedValue({ data: { id: "user-1" }, error: null });
  mockTeamsSingle.mockResolvedValue({ data: { team: "team-1" }, error: null });
  mockKeysSingle.mockResolvedValue({ data: { value: "nixak-test" }, error: null });
}

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const DEFAULT_FILE_DATA = {
  dates: ["2024-01-01", "2024-01-02"],
  values: [100, 200],
  freq: "D",
};

async function getTools(
  overrides: {
    fileData?: object | null;
    webSearchEnabled?: boolean;
    rawFileContent?: string;
  } = {}
) {
  capturedStreamTextParams = null;
  setupSuccessfulAuth();

  const body: Record<string, unknown> = {
    messages: [{ role: "user", content: "hello" }],
    apiKeyId: "key-1",
    fileData: "fileData" in overrides ? overrides.fileData : DEFAULT_FILE_DATA,
    webSearchEnabled: overrides.webSearchEnabled ?? false,
  };

  if ("rawFileContent" in overrides) {
    body.rawFileContent = overrides.rawFileContent;
  }

  const { POST } = await import("@/app/api/chat/route");
  const req = new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await POST(req as never);
  return capturedStreamTextParams?.tools as Record<string, { execute: (...a: unknown[]) => unknown }>;
}

// ═══════════════════════════════════════════════════════════
// Part 1: Exported utility functions
// ═══════════════════════════════════════════════════════════
describe("trimToolResults", () => {
  // Import is done at the top of each describe scope via a dynamic import
  // to avoid issues with module mocking order.
  it("returns non-object messages unchanged", async () => {
    const { trimToolResults } = await import("@/app/api/chat/route");
    const input = ["hello", 42, null, undefined, true];
    expect(trimToolResults(input)).toEqual(input);
  });

  it("returns messages with role !== 'tool' unchanged", async () => {
    const { trimToolResults } = await import("@/app/api/chat/route");
    const msg = { role: "user", content: [{ type: "tool-result", result: { actual: [1, 2] } }] };
    const result = trimToolResults([msg]);
    expect(result[0]).toEqual(msg);
  });

  it("returns tool messages with non-array content unchanged", async () => {
    const { trimToolResults } = await import("@/app/api/chat/route");
    const msg = { role: "tool", content: "not-an-array" };
    const result = trimToolResults([msg]);
    expect(result[0]).toEqual(msg);
  });

  it("keeps tool messages with error results intact", async () => {
    const { trimToolResults } = await import("@/app/api/chat/route");
    const part = { type: "tool-result", result: { error: "Something went wrong" } };
    const msg = { role: "tool", content: [part] };
    const result = trimToolResults([msg]) as Array<{ content: unknown[] }>;
    const content = result[0].content;
    expect(content[0]).toEqual(part);
  });

  it("trims generate_forecast results with large arrays", async () => {
    const { trimToolResults } = await import("@/app/api/chat/route");
    const dates = ["2024-01-01", "2024-01-02", "2024-01-03"];
    const part = {
      type: "tool-result",
      result: {
        actual: [100, 200, 300],
        forecast: [110, 210, 310],
        dates,
        model: "timegpt-1",
        horizon: 3,
        freq: "D",
        reason: "test",
      },
    };
    const msg = { role: "tool", content: [part] };
    const result = trimToolResults([msg]) as Array<{ content: unknown[] }>;
    const trimmedPart = result[0].content[0] as { result: Record<string, unknown> };
    expect(trimmedPart.result._note).toContain("omitted");
    expect(trimmedPart.result.actual_points).toBe(3);
    expect(trimmedPart.result.forecast_points).toBe(3);
    expect(trimmedPart.result.date_range).toBe("2024-01-01 to 2024-01-03");
    expect(trimmedPart.result.model).toBe("timegpt-1");
  });

  it("keeps non-generate_forecast tool results unchanged", async () => {
    const { trimToolResults } = await import("@/app/api/chat/route");
    const part = {
      type: "tool-result",
      result: { analysis_type: "summary", series_length: 10 },
    };
    const msg = { role: "tool", content: [part] };
    const result = trimToolResults([msg]) as Array<{ content: unknown[] }>;
    expect(result[0].content[0]).toEqual(part);
  });

  it("handles missing dates array gracefully", async () => {
    const { trimToolResults } = await import("@/app/api/chat/route");
    const part = {
      type: "tool-result",
      result: {
        actual: [1, 2, 3],
        forecast: [4, 5, 6],
        // no dates field
        model: "timegpt-1",
        horizon: 3,
        freq: "D",
        reason: "test",
      },
    };
    const msg = { role: "tool", content: [part] };
    const result = trimToolResults([msg]) as Array<{ content: unknown[] }>;
    const trimmedPart = result[0].content[0] as { result: Record<string, unknown> };
    expect(trimmedPart.result.date_range).toBeUndefined();
    expect(trimmedPart.result.actual_points).toBe(3);
  });
});

describe("generateFutureDates", () => {
  it("generates hourly dates", async () => {
    const { generateFutureDates } = await import("@/shared/lib/generate-future-dates");
    const dates = generateFutureDates("2024-01-01T00:00:00", "H", 3);
    expect(dates).toHaveLength(3);
    // Hourly frequencies include the time component (YYYY-MM-DDTHH:MM:SS)
    dates.forEach((d) => expect(d).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/));
  });

  it("generates daily dates", async () => {
    const { generateFutureDates } = await import("@/shared/lib/generate-future-dates");
    const dates = generateFutureDates("2024-01-01", "D", 3);
    expect(dates).toHaveLength(3);
    expect(dates[0]).toBe("2024-01-02");
    expect(dates[1]).toBe("2024-01-03");
    expect(dates[2]).toBe("2024-01-04");
  });

  it("generates weekly dates", async () => {
    const { generateFutureDates } = await import("@/shared/lib/generate-future-dates");
    const dates = generateFutureDates("2024-01-01", "W", 2);
    expect(dates).toHaveLength(2);
    expect(dates[0]).toBe("2024-01-08");
    expect(dates[1]).toBe("2024-01-15");
  });

  it("generates monthly dates", async () => {
    const { generateFutureDates } = await import("@/shared/lib/generate-future-dates");
    // Use a date string and rely on Date logic; just verify correct count and
    // that each date is a valid ISO date string.
    const dates = generateFutureDates("2024-01-01", "M", 3);
    expect(dates).toHaveLength(3);
    // Each result must be a 10-char ISO date slice
    dates.forEach((d) => expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/));
    // Month numbers should be increasing: feb, mar, apr (or account for tz shift)
    const months = dates.map((d) => parseInt(d.slice(5, 7), 10));
    expect(months[0]).toBeGreaterThan(1); // after January
    expect(months[1]).toBeGreaterThan(months[0]);
    expect(months[2]).toBeGreaterThan(months[1]);
  });

  it("generates yearly dates", async () => {
    const { generateFutureDates } = await import("@/shared/lib/generate-future-dates");
    const dates = generateFutureDates("2024-01-01", "Y", 2);
    expect(dates).toHaveLength(2);
    expect(dates[0]).toBe("2025-01-01");
    expect(dates[1]).toBe("2026-01-01");
  });

  it("falls back to daily for unknown frequency", async () => {
    const { generateFutureDates } = await import("@/shared/lib/generate-future-dates");
    const dates = generateFutureDates("2024-01-01", "UNKNOWN", 2);
    expect(dates).toHaveLength(2);
    expect(dates[0]).toBe("2024-01-02");
    expect(dates[1]).toBe("2024-01-03");
  });

  it("generates correct count", async () => {
    const { generateFutureDates } = await import("@/shared/lib/generate-future-dates");
    const dates = generateFutureDates("2024-06-15", "D", 7);
    expect(dates).toHaveLength(7);
  });
});

// ═══════════════════════════════════════════════════════════
// Part 2: POST handler — auth + validation
// ═══════════════════════════════════════════════════════════
describe("POST /api/chat — auth + validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStreamTextParams = null;
  });

  it("returns 401 when user is null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue(null);
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [], apiKeyId: "key-1", webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.error).toBe("Unauthorized");
  });

  it("returns 403 when user email is not @nixtla.io", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "user-x",
      email: "hacker@evil.com",
    });
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [], apiKeyId: "key-1", webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toMatch(/Forbidden/);
  });

  it("returns 400 on invalid JSON body", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "u1", email: "ada@nixtla.io" });
    const { POST } = await import("@/app/api/chat/route");

    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json{{{{",
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("Invalid JSON body");
  });

  it("returns 400 when apiKeyId is missing", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "u1", email: "ada@nixtla.io" });
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [{ role: "user", content: "hello" }], webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("apiKeyId is required");
  });

  it("returns 400 when user record lookup returns error", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "u1", email: "ada@nixtla.io" });
    mockUsersSingle.mockResolvedValue({ data: null, error: { message: "DB error" } });
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [{ role: "user", content: "hello" }], apiKeyId: "key-1", webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("User record not found.");
  });

  it("returns 400 when user record is null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "u1", email: "ada@nixtla.io" });
    mockUsersSingle.mockResolvedValue({ data: null, error: null });
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [{ role: "user", content: "hello" }], apiKeyId: "key-1", webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("User record not found.");
  });

  it("returns 400 when team lookup returns error", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "u1", email: "ada@nixtla.io" });
    mockUsersSingle.mockResolvedValue({ data: { id: "user-1" }, error: null });
    mockTeamsSingle.mockResolvedValue({ data: null, error: { message: "no team" } });
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [{ role: "user", content: "hello" }], apiKeyId: "key-1", webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("Team not found for user.");
  });

  it("returns 400 when teamLink is null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "u1", email: "ada@nixtla.io" });
    mockUsersSingle.mockResolvedValue({ data: { id: "user-1" }, error: null });
    mockTeamsSingle.mockResolvedValue({ data: null, error: null });
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [{ role: "user", content: "hello" }], apiKeyId: "key-1", webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("Team not found for user.");
  });

  it("returns 403 when key lookup returns error", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "u1", email: "ada@nixtla.io" });
    mockUsersSingle.mockResolvedValue({ data: { id: "user-1" }, error: null });
    mockTeamsSingle.mockResolvedValue({ data: { team: "team-1" }, error: null });
    mockKeysSingle.mockResolvedValue({ data: null, error: { message: "key not found" } });
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [{ role: "user", content: "hello" }], apiKeyId: "key-1", webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toMatch(/API key not found/);
  });

  it("returns 403 when keyRecord has no value", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "u1", email: "ada@nixtla.io" });
    mockUsersSingle.mockResolvedValue({ data: { id: "user-1" }, error: null });
    mockTeamsSingle.mockResolvedValue({ data: { team: "team-1" }, error: null });
    mockKeysSingle.mockResolvedValue({ data: { value: null }, error: null });
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({ messages: [{ role: "user", content: "hello" }], apiKeyId: "key-1", webSearchEnabled: false }) as never
    );
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toMatch(/API key not found/);
  });

  it("successful request calls streamText and returns 200", async () => {
    setupSuccessfulAuth();
    const { POST } = await import("@/app/api/chat/route");

    const res = await POST(
      makeRequest({
        messages: [{ role: "user", content: "hello" }],
        apiKeyId: "key-1",
        fileData: DEFAULT_FILE_DATA,
        webSearchEnabled: false,
      }) as never
    );
    expect(res.status).toBe(200);
    expect(capturedStreamTextParams).not.toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════
// Part 3: Tool execute functions
// ═══════════════════════════════════════════════════════════

// ── analyze_data ─────────────────────────────────────────
describe("tool: analyze_data", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStreamTextParams = null;
  });

  it("returns error when no file data", async () => {
    const tools = await getTools({ fileData: null });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "summary",
    });
    expect((result as { error: string }).error).toMatch(/No data/);
  });

  it("returns error when values array is empty", async () => {
    const tools = await getTools({ fileData: { dates: [], values: [], freq: "D" } });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "summary",
    });
    expect((result as { error: string }).error).toMatch(/No data points/);
  });

  it("returns summary analysis with statistics and date_range", async () => {
    const tools = await getTools({
      fileData: {
        dates: ["2024-01-01", "2024-01-02", "2024-01-03"],
        values: [10, 20, 30],
        freq: "D",
        filename: "test.csv",
      },
    });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "summary",
    }) as Record<string, unknown>;
    expect(result.analysis_type).toBe("summary");
    expect(result.statistics).toBeDefined();
    const stats = result.statistics as Record<string, unknown>;
    expect(stats.min).toBe(10);
    expect(stats.max).toBe(30);
    expect(stats.mean).toBe(20);
    const dateRange = result.date_range as Record<string, string>;
    expect(dateRange.start).toBe("2024-01-01");
    expect(dateRange.end).toBe("2024-01-03");
  });

  it("returns trend analysis with trend_direction and percentages", async () => {
    // Values that increase strongly: second half clearly bigger than first
    const tools = await getTools({
      fileData: {
        dates: ["2024-01-01", "2024-01-02", "2024-01-03", "2024-01-04"],
        values: [10, 12, 100, 120],
        freq: "D",
      },
    });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "trend",
    }) as Record<string, unknown>;
    expect(result.analysis_type).toBe("trend");
    expect(result.trend_direction).toBeDefined();
    expect(typeof result.trend_change_percent).toBe("string");
    expect((result.trend_change_percent as string).endsWith("%")).toBe(true);
    expect(result.first_half_mean).toBeDefined();
    expect(result.second_half_mean).toBeDefined();
  });

  it("returns seasonality analysis with has_seasonality=true for large dataset with high CV", async () => {
    // Generate 24 values with high variation (high CV) to trigger seasonality detection
    const values = Array.from({ length: 24 }, (_, i) => (i % 12 === 0 ? 1000 : 10));
    const dates = Array.from({ length: 24 }, (_, i) => `2024-01-${String(i + 1).padStart(2, "0")}`);
    const tools = await getTools({ fileData: { dates, values, freq: "M" } });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "seasonality",
    }) as Record<string, unknown>;
    expect(result.analysis_type).toBe("seasonality");
    expect(result.has_seasonality).toBe(true);
    expect(result.coefficient_of_variation).toBeDefined();
  });

  it("returns seasonality analysis with has_seasonality=false for small dataset", async () => {
    const tools = await getTools({
      fileData: {
        dates: ["2024-01-01", "2024-01-02"],
        values: [100, 105],
        freq: "D",
      },
    });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "seasonality",
    }) as Record<string, unknown>;
    expect(result.has_seasonality).toBe(false);
  });

  it("returns anomaly analysis with anomaly_count", async () => {
    // Put a clear spike to trigger anomaly detection
    const values = [100, 101, 99, 100, 102, 99, 100, 10000, 101, 100];
    const dates = values.map((_, i) => `2024-01-${String(i + 1).padStart(2, "0")}`);
    const tools = await getTools({ fileData: { dates, values, freq: "D" } });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "anomalies",
    }) as Record<string, unknown>;
    expect(result.analysis_type).toBe("anomalies");
    expect(typeof result.anomaly_count).toBe("number");
    expect(result.anomaly_count).toBeGreaterThan(0);
  });

  it("returns error for unknown analysis_type", async () => {
    const tools = await getTools();
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "invalid_type",
    }) as Record<string, unknown>;
    expect(result.error).toBe("Unknown analysis type");
  });

  it("returns correct median for even-length arrays", async () => {
    // [10, 20, 30, 40] — sorted, median = (20+30)/2 = 25
    const tools = await getTools({
      fileData: {
        dates: ["2024-01-01", "2024-01-02", "2024-01-03", "2024-01-04"],
        values: [10, 40, 20, 30],
        freq: "D",
      },
    });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "summary",
    }) as Record<string, unknown>;
    const stats = result.statistics as Record<string, number>;
    expect(stats.median).toBe(25);
  });

  it("returns correct median for odd-length arrays", async () => {
    // [10, 20, 30] — sorted, median = 20
    const tools = await getTools({
      fileData: {
        dates: ["2024-01-01", "2024-01-02", "2024-01-03"],
        values: [30, 10, 20],
        freq: "D",
      },
    });
    const result = await (tools.analyze_data as { execute: (a: unknown) => unknown }).execute({
      analysis_type: "summary",
    }) as Record<string, unknown>;
    const stats = result.statistics as Record<string, number>;
    expect(stats.median).toBe(20);
  });
});

// ── generate_forecast ─────────────────────────────────────
describe("tool: generate_forecast", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStreamTextParams = null;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns error when no file data", async () => {
    const tools = await getTools({ fileData: null });
    const result = await (tools.generate_forecast as { execute: (a: unknown) => unknown }).execute({
      model: "timegpt-1",
      horizon: 7,
      freq: "D",
      reason: "test",
    });
    expect((result as { error: string }).error).toMatch(/No file data/);
  });

  it("returns result when fetch succeeds with no intervals", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ mean: [110, 120, 130] }),
    }));

    const tools = await getTools();
    const result = await (tools.generate_forecast as { execute: (a: unknown) => unknown }).execute({
      model: "timegpt-1",
      horizon: 3,
      freq: "D",
      reason: "test forecast",
    }) as Record<string, unknown>;

    expect(result.forecast).toEqual([110, 120, 130]);
    expect(result.actual).toEqual([100, 200]);
    expect(Array.isArray(result.dates)).toBe(true);
    expect(result.model).toBe("timegpt-1");
    expect(result.lo80).toBeUndefined();
    expect(result.hi80).toBeUndefined();
  });

  it("returns result with confidence intervals when present", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        mean: [110, 120],
        intervals: {
          "lo-80": [90, 100],
          "hi-80": [130, 140],
          "lo-95": [80, 90],
          "hi-95": [140, 150],
        },
      }),
    }));

    const tools = await getTools();
    const result = await (tools.generate_forecast as { execute: (a: unknown) => unknown }).execute({
      model: "timegpt-1",
      horizon: 2,
      freq: "D",
      confidence_level: 80,
      reason: "test",
    }) as Record<string, unknown>;

    expect(result.lo80).toEqual([90, 100]);
    expect(result.hi80).toEqual([130, 140]);
    expect(result.lo95).toEqual([80, 90]);
    expect(result.hi95).toEqual([140, 150]);
  });

  it("returns error when Nixtla API returns non-ok with detail field", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ detail: "Validation error in payload" }),
    }));

    const tools = await getTools();
    const result = await (tools.generate_forecast as { execute: (a: unknown) => unknown }).execute({
      model: "timegpt-1",
      horizon: 7,
      freq: "D",
      reason: "test",
    }) as Record<string, unknown>;

    expect(result.error).toBe("Validation error in payload");
  });

  it("returns error when Nixtla API returns non-ok with message field", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: "Internal server error" }),
    }));

    const tools = await getTools();
    const result = await (tools.generate_forecast as { execute: (a: unknown) => unknown }).execute({
      model: "timegpt-1",
      horizon: 7,
      freq: "D",
      reason: "test",
    }) as Record<string, unknown>;

    expect(result.error).toBe("Internal server error");
  });

  it("returns error when fetch throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network failure")));

    const tools = await getTools();
    const result = await (tools.generate_forecast as { execute: (a: unknown) => unknown }).execute({
      model: "timegpt-1",
      horizon: 7,
      freq: "D",
      reason: "test",
    }) as Record<string, unknown>;

    expect(result.error).toBe("Network failure");
  });

  it("includes confidence_level as level array in request body", async () => {
    let capturedFetchBody: Record<string, unknown> | null = null;
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (_url: unknown, opts: { body: string }) => {
      capturedFetchBody = JSON.parse(opts.body);
      return { ok: true, json: async () => ({ mean: [110] }) };
    }));

    const tools = await getTools();
    await (tools.generate_forecast as { execute: (a: unknown) => unknown }).execute({
      model: "timegpt-1",
      horizon: 1,
      freq: "D",
      confidence_level: 95,
      reason: "test",
    });

    expect(capturedFetchBody?.level).toEqual([95]);
  });
});

// ── transform_data ────────────────────────────────────────
describe("tool: transform_data", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStreamTextParams = null;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns error when rawFileContent not available", async () => {
    const tools = await getTools({ fileData: DEFAULT_FILE_DATA });
    // No rawFileContent in body
    const result = await (tools.transform_data as { execute: (a: unknown) => unknown }).execute({
      code: "function transformData(c) { return {}; }",
      explanation: "test",
    }) as Record<string, unknown>;
    expect(result.error).toMatch(/No raw file content/);
  });

  it("returns error when sandbox returns error field", async () => {
    mockSandboxTransformData.mockResolvedValue({ error: "Syntax error in code" });

    const tools = await getTools({ rawFileContent: "date,value\n2024-01-01,100" });
    const result = await (tools.transform_data as { execute: (a: unknown) => unknown }).execute({
      code: "function transformData(c) { throw 'oops'; }",
      explanation: "bad code",
    }) as Record<string, unknown>;
    expect(result.error).toBe("Syntax error in code");
  });

  it("returns success result when sandbox returns valid data", async () => {
    mockSandboxTransformData.mockResolvedValue({
      dates: ["2024-01-01", "2024-01-02", "2024-01-03"],
      values: [100, 200, 300],
      freq: "D",
    });

    const tools = await getTools({ rawFileContent: "date,value\n2024-01-01,100" });
    const result = await (tools.transform_data as { execute: (a: unknown) => unknown }).execute({
      code: "function transformData(c) { return {dates:['2024-01-01'],values:[100],freq:'D'}; }",
      explanation: "Extract date and value columns",
    }) as Record<string, unknown>;
    expect(result.success).toBe(true);
    expect(result.rows).toBe(3);
    expect(result.freq).toBe("D");
    expect(Array.isArray(result.dates)).toBe(true);
  });

  it("returns error when sandbox throws", async () => {
    mockSandboxTransformData.mockRejectedValue(new Error("Timeout"));

    const tools = await getTools({ rawFileContent: "date,value\n2024-01-01,100" });
    const result = await (tools.transform_data as { execute: (a: unknown) => unknown }).execute({
      code: "function transformData(c) { return {}; }",
      explanation: "test",
    }) as Record<string, unknown>;
    expect(result.error).toBe("Timeout");
  });

  it("returns fallback message when a non-Error is thrown", async () => {
    mockSandboxTransformData.mockRejectedValue("string-error");

    const tools = await getTools({ rawFileContent: "date,value\n2024-01-01,100" });
    const result = await (tools.transform_data as { execute: (a: unknown) => unknown }).execute({
      code: "function transformData(c) { return {}; }",
      explanation: "test",
    }) as Record<string, unknown>;
    expect(result.error).toBe("Sandbox call failed");
  });

  it("returns success without updating transformedData when sandbox result has no dates/values", async () => {
    mockSandboxTransformData.mockResolvedValue({ summary: "no transformation needed" });

    const tools = await getTools({ rawFileContent: "date,value\n2024-01-01,100" });
    const result = await (tools.transform_data as { execute: (a: unknown) => unknown }).execute({
      code: "function transformData(c) { return { summary: 'done' }; }",
      explanation: "no-op transform",
    }) as Record<string, unknown>;
    expect(result.success).toBe(true);
    expect(result.rows).toBe(0);
  });
});

// ── run_code ──────────────────────────────────────────────
describe("tool: run_code", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStreamTextParams = null;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns result on success", async () => {
    mockSandboxRunCode.mockResolvedValue({ stdout: "42\n", stderr: "", exitCode: 0 });

    const tools = await getTools();
    const result = await (tools.run_code as { execute: (a: unknown) => unknown }).execute({
      code: "console.log(40+2)",
      reason: "compute sum",
    }) as Record<string, unknown>;
    expect(result.stdout).toBe("42\n");
    expect(result.exitCode).toBe(0);
  });

  it("returns error when sandbox throws", async () => {
    mockSandboxRunCode.mockRejectedValue(new Error("Connection refused"));

    const tools = await getTools();
    const result = await (tools.run_code as { execute: (a: unknown) => unknown }).execute({
      code: "console.log('test')",
      reason: "test",
    }) as Record<string, unknown>;
    expect(result.error).toBe("Connection refused");
  });

  it("returns fallback message when a non-Error is thrown", async () => {
    mockSandboxRunCode.mockRejectedValue(42);

    const tools = await getTools();
    const result = await (tools.run_code as { execute: (a: unknown) => unknown }).execute({
      code: "console.log('test')",
      reason: "test",
    }) as Record<string, unknown>;
    expect(result.error).toBe("Sandbox call failed");
  });
});

// ── search_web ────────────────────────────────────────────
describe("tool: search_web (webSearchEnabled: true)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStreamTextParams = null;
    process.env.EXA_API_KEY = "exa-test-key";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.EXA_API_KEY;
  });

  it("search_web tool exists when webSearchEnabled is true", async () => {
    const tools = await getTools({ webSearchEnabled: true });
    expect(tools.search_web).toBeDefined();
  });

  it("returns error when EXA_API_KEY not set", async () => {
    delete process.env.EXA_API_KEY;
    const tools = await getTools({ webSearchEnabled: true });
    const result = await (tools.search_web as { execute: (a: unknown) => unknown }).execute({
      query: "inflation data",
      purpose: "exogenous variable",
    }) as Record<string, unknown>;
    expect(result.error).toMatch(/EXA_API_KEY/);
  });

  it("returns error when Exa API returns non-ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
    }));

    const tools = await getTools({ webSearchEnabled: true });
    const result = await (tools.search_web as { execute: (a: unknown) => unknown }).execute({
      query: "GDP growth",
      purpose: "forecast context",
    }) as Record<string, unknown>;
    expect(result.error).toMatch(/401/);
  });

  it("returns results on success with text field", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          { title: "Article 1", url: "https://example.com/1", text: "Inflation data for 2024..." },
          { title: "Article 2", url: "https://example.com/2", text: "Economic outlook..." },
        ],
      }),
    }));

    const tools = await getTools({ webSearchEnabled: true });
    const result = await (tools.search_web as { execute: (a: unknown) => unknown }).execute({
      query: "inflation rate",
      purpose: "exogenous variable",
    }) as Record<string, unknown>;
    const results = result.results as Array<Record<string, string>>;
    expect(Array.isArray(results)).toBe(true);
    expect(results).toHaveLength(2);
    expect(results[0].title).toBe("Article 1");
    expect(results[0].snippet).toBe("Inflation data for 2024...");
  });

  it("returns empty snippet when no text field", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          { title: "Article without text", url: "https://example.com/3" },
        ],
      }),
    }));

    const tools = await getTools({ webSearchEnabled: true });
    const result = await (tools.search_web as { execute: (a: unknown) => unknown }).execute({
      query: "market data",
      purpose: "context",
    }) as Record<string, unknown>;
    const results = result.results as Array<Record<string, string>>;
    expect(results[0].snippet).toBe("");
  });

  it("returns error when fetch throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Search failed")));

    const tools = await getTools({ webSearchEnabled: true });
    const result = await (tools.search_web as { execute: (a: unknown) => unknown }).execute({
      query: "GDP",
      purpose: "context",
    }) as Record<string, unknown>;
    expect(result.error).toBe("Search failed");
  });

  it("returns fallback message when a non-Error is thrown", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue({ code: "ECONNRESET" }));

    const tools = await getTools({ webSearchEnabled: true });
    const result = await (tools.search_web as { execute: (a: unknown) => unknown }).execute({
      query: "GDP",
      purpose: "context",
    }) as Record<string, unknown>;
    expect(result.error).toBe("Search failed");
  });

  it("returns empty results array when data.results is null", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: null }),
    }));

    const tools = await getTools({ webSearchEnabled: true });
    const result = await (tools.search_web as { execute: (a: unknown) => unknown }).execute({
      query: "missing results",
      purpose: "context",
    }) as Record<string, unknown>;
    expect(result.results).toEqual([]);
  });
});

describe("search_web NOT present when webSearchEnabled is false", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedStreamTextParams = null;
  });

  it("search_web is not in tools when webSearchEnabled is false", async () => {
    const tools = await getTools({ webSearchEnabled: false });
    expect(tools.search_web).toBeUndefined();
  });
});
