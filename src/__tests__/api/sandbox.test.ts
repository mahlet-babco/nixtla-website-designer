import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ---------- module mocks (must be hoisted before any imports) ----------

vi.mock("next/server", () => ({
  NextRequest: class MockNextRequest extends Request {
    constructor(input: string | URL, init?: RequestInit) {
      super(input, init);
    }
  },
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => ({
      data,
      status: init?.status ?? 200,
      json: async () => data,
    }),
  },
}));

const mockGetAuthenticatedUser = vi.fn();
vi.mock("@/shared/lib/supabase/server", () => ({
  getAuthenticatedUser: (...args: unknown[]) =>
    mockGetAuthenticatedUser(...args),
}));

// ---------- Vercel Sandbox mock ----------
const mockSandboxTransformData = vi.fn();
const mockSandboxRunCode = vi.fn();

vi.mock("@/shared/lib/vercel-sandbox", () => ({
  sandboxTransformData: (...args: unknown[]) => mockSandboxTransformData(...args),
  sandboxRunCode: (...args: unknown[]) => mockSandboxRunCode(...args),
}));

// ---------- helpers ----------

function makeRequest(
  endpoint: string | null,
  body: unknown = { code: "console.log('hello')" }
) {
  const url =
    endpoint !== null
      ? `http://localhost/api/sandbox?endpoint=${endpoint}`
      : "http://localhost/api/sandbox";
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// ---------- tests ----------

describe("POST /api/sandbox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: authenticated nixtla user
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "user-1",
      email: "test@nixtla.io",
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ── Auth guards ────────────────────────────────────────

  it("returns 403 when user is not authenticated", async () => {
    mockGetAuthenticatedUser.mockResolvedValue(null);

    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(makeRequest("transform") as never);

    expect(response.status).toBe(403);
    const data = JSON.parse(await response.text());
    expect(data.error).toBe("Forbidden");
  });

  it("returns 403 when user email is not @nixtla.io domain", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "user-2",
      email: "external@example.com",
    });

    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(makeRequest("transform") as never);

    expect(response.status).toBe(403);
    const data = JSON.parse(await response.text());
    expect(data.error).toBe("Forbidden");
  });

  // ── Input validation ───────────────────────────────────

  it("returns 400 when no endpoint param is provided", async () => {
    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(makeRequest(null) as never);

    expect(response.status).toBe(400);
    const data = JSON.parse(await response.text());
    expect(data.error).toBe("endpoint query parameter is required");
  });

  it("returns 400 for unknown endpoint value", async () => {
    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(makeRequest("unknown-endpoint") as never);

    expect(response.status).toBe(400);
    const data = JSON.parse(await response.text());
    expect(data.error).toBe("endpoint must be one of: transform, run");
  });

  // ── transform endpoint ─────────────────────────────────

  it("returns 200 with sandbox result for transform endpoint", async () => {
    const sandboxResult = { dates: ["2024-01-01"], values: [100], freq: "D" };
    mockSandboxTransformData.mockResolvedValue(sandboxResult);

    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(
      makeRequest("transform", {
        code: "function transformData(c) { return {}; }",
        rawContent: "date,value\n2024-01-01,100",
      }) as never
    );

    expect(response.status).toBe(200);
    const data = JSON.parse(await response.text());
    expect(data).toEqual(sandboxResult);
  });

  it("passes code and rawContent to sandboxTransformData", async () => {
    mockSandboxTransformData.mockResolvedValue({ dates: [], values: [] });

    const { POST } = await import("@/app/api/sandbox/route");
    await POST(
      makeRequest("transform", {
        code: "function transformData(c) { return {}; }",
        rawContent: "my,csv\ndata",
      }) as never
    );

    expect(mockSandboxTransformData).toHaveBeenCalledWith(
      "function transformData(c) { return {}; }",
      "my,csv\ndata"
    );
  });

  it("returns 502 when sandboxTransformData throws", async () => {
    mockSandboxTransformData.mockRejectedValue(new Error("VM crashed"));

    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(makeRequest("transform") as never);

    expect(response.status).toBe(502);
    const data = JSON.parse(await response.text());
    expect(data.error).toBe("VM crashed");
  });

  // ── run endpoint ───────────────────────────────────────

  it("returns 200 with sandbox result for run endpoint", async () => {
    const sandboxResult = { stdout: "42\n", stderr: "", exitCode: 0 };
    mockSandboxRunCode.mockResolvedValue(sandboxResult);

    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(
      makeRequest("run", { code: "console.log(42)" }) as never
    );

    expect(response.status).toBe(200);
    const data = JSON.parse(await response.text());
    expect(data).toEqual(sandboxResult);
  });

  it("passes code and input to sandboxRunCode", async () => {
    mockSandboxRunCode.mockResolvedValue({ stdout: "", stderr: "", exitCode: 0 });

    const { POST } = await import("@/app/api/sandbox/route");
    await POST(
      makeRequest("run", {
        code: "console.log(INPUT.x)",
        input: { x: 42 },
      }) as never
    );

    expect(mockSandboxRunCode).toHaveBeenCalledWith(
      "console.log(INPUT.x)",
      { x: 42 }
    );
  });

  it("returns 502 when sandboxRunCode throws", async () => {
    mockSandboxRunCode.mockRejectedValue(new Error("OOM"));

    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(makeRequest("run") as never);

    expect(response.status).toBe(502);
    const data = JSON.parse(await response.text());
    expect(data.error).toBe("OOM");
  });

  it("returns 502 with fallback message for non-Error throws", async () => {
    mockSandboxRunCode.mockRejectedValue("unknown failure");

    const { POST } = await import("@/app/api/sandbox/route");
    const response = await POST(makeRequest("run") as never);

    expect(response.status).toBe(502);
    const data = JSON.parse(await response.text());
    expect(data.error).toBe("Sandbox execution failed");
  });
});
