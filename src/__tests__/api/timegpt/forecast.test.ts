import { describe, it, expect, vi, beforeEach } from "vitest";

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

// ---------- helpers ----------

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/timegpt/forecast", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makeValidBody(overrides: Record<string, unknown> = {}) {
  return {
    apiKey: "test-api-key",
    series: { y: [1, 2, 3], sizes: [3] },
    freq: "D",
    h: 5,
    model: "timegpt-1",
    ...overrides,
  };
}

function mockFetch(response: Partial<Response & { ok: boolean }>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(response))
  );
}

// ---------- tests ----------

describe("POST /api/timegpt/forecast", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: authenticated nixtla user
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "user-1",
      email: "test@nixtla.io",
    });
  });

  // 1. Returns 401 when getAuthenticatedUser returns null
  it("returns 401 when user is not authenticated", async () => {
    mockGetAuthenticatedUser.mockResolvedValue(null);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(401);
    const data = await response.json();
    expect(data.error).toBe("Unauthorized");
  });

  // 2. Returns 403 when user email doesn't end with @nixtla.io
  it("returns 403 when user email is not @nixtla.io domain", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "user-2",
      email: "external@example.com",
    });

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(403);
    const data = await response.json();
    expect(data.error).toContain("Forbidden");
  });

  // 3. Returns 400 on invalid JSON body
  it("returns 400 on invalid JSON body", async () => {
    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const badRequest = new Request("http://localhost/api/timegpt/forecast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-valid-json",
    });

    const response = await POST(badRequest as never);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Invalid JSON body");
  });

  // 4. Returns 400 when apiKey is missing
  it("returns 400 when apiKey is missing", async () => {
    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const body = makeValidBody();
    delete (body as Record<string, unknown>).apiKey;

    const response = await POST(makeRequest(body) as never);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("apiKey is required");
  });

  // 5. Returns 400 when series.y or series.sizes is missing
  it("returns 400 when series.y is missing", async () => {
    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(
      makeRequest(makeValidBody({ series: { sizes: [3] } })) as never
    );

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("series.y is required and must be an array");
  });

  it("returns 400 when series.sizes is missing", async () => {
    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(
      makeRequest(makeValidBody({ series: { y: [1, 2, 3] } })) as never
    );

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("series.sizes is required and must be an array");
  });

  // 6. Returns 400 when freq, h, or model is missing
  it("returns 400 when freq is missing", async () => {
    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const body = makeValidBody();
    delete (body as Record<string, unknown>).freq;

    const response = await POST(makeRequest(body) as never);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("freq is required");
  });

  it("returns 400 when h is missing", async () => {
    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const body = makeValidBody();
    delete (body as Record<string, unknown>).h;

    const response = await POST(makeRequest(body) as never);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("h is required and must be a number");
  });

  it("returns 400 when model is missing", async () => {
    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const body = makeValidBody();
    delete (body as Record<string, unknown>).model;

    const response = await POST(makeRequest(body) as never);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("model is required");
  });

  // 7. Returns 502 when fetch throws a network error
  it("returns 502 when fetch throws a network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("Network failure")))
    );

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(502);
    const data = await response.json();
    expect(data.error).toBe("Network failure");
  });

  it("returns 502 with fallback message when fetch throws a non-Error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject("string error"))
    );

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(502);
    const data = await response.json();
    expect(data.error).toBe("Failed to reach Nixtla API");
  });

  // 8. Returns proxied error when Nixtla returns non-ok (with detail field)
  it("returns proxied error with detail field when Nixtla returns non-ok", async () => {
    mockFetch({
      ok: false,
      status: 422,
      json: async () => ({ detail: "Validation error from Nixtla" }),
    } as never);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(422);
    const data = await response.json();
    expect(data.error).toBe("Validation error from Nixtla");
  });

  // 9. Returns proxied error (with message field, no detail)
  it("returns proxied error with message field when no detail is present", async () => {
    mockFetch({
      ok: false,
      status: 429,
      json: async () => ({ message: "Rate limit exceeded" }),
    } as never);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(429);
    const data = await response.json();
    expect(data.error).toBe("Rate limit exceeded");
  });

  // 10. Returns proxied error (no detail/message, uses status)
  it("returns proxied error with status fallback when no detail or message", async () => {
    mockFetch({
      ok: false,
      status: 500,
      json: async () => ({}),
    } as never);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(500);
    const data = await response.json();
    expect(data.error).toBe("Nixtla API error: 500");
  });

  it("handles non-ok response with broken JSON gracefully", async () => {
    mockFetch({
      ok: false,
      status: 500,
      json: async () => { throw new Error("invalid json"); },
    } as never);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(500);
    const data = await response.json();
    expect(data.error).toBe("Nixtla API error: 500");
  });

  // 11. Returns 200 with result on success
  it("returns 200 with result on success", async () => {
    const nixtlaResult = { forecast: [10, 11, 12] };
    mockFetch({
      ok: true,
      json: async () => nixtlaResult,
    } as never);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    const response = await POST(makeRequest(makeValidBody()) as never);

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual(nixtlaResult);
  });

  // 12. Includes level in request when provided
  it("includes level in Nixtla request when provided", async () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, json: async () => ({}) })
    );
    vi.stubGlobal("fetch", fetchSpy);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    await POST(makeRequest(makeValidBody({ level: [80, 95] })) as never);

    expect(fetchSpy).toHaveBeenCalledOnce();
    const callArgs = (fetchSpy.mock.calls as any)[0];
    const sentBody = JSON.parse(callArgs[1].body as string);
    expect(sentBody.level).toEqual([80, 95]);
  });

  // 13. Includes finetune_steps when > 0
  it("includes finetune_steps in Nixtla request when > 0", async () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, json: async () => ({}) })
    );
    vi.stubGlobal("fetch", fetchSpy);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    await POST(makeRequest(makeValidBody({ finetune_steps: 10 })) as never);

    const sentBody = JSON.parse((fetchSpy.mock.calls as any)[0][1].body as string);
    expect(sentBody.finetune_steps).toBe(10);
  });

  // 14. Does NOT include level when empty array
  it("does not include level in Nixtla request when level is empty array", async () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, json: async () => ({}) })
    );
    vi.stubGlobal("fetch", fetchSpy);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    await POST(makeRequest(makeValidBody({ level: [] })) as never);

    const sentBody = JSON.parse((fetchSpy.mock.calls as any)[0][1].body as string);
    expect(sentBody).not.toHaveProperty("level");
  });

  // 15. Does NOT include finetune_steps when undefined or 0
  it("does not include finetune_steps when undefined", async () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, json: async () => ({}) })
    );
    vi.stubGlobal("fetch", fetchSpy);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    await POST(makeRequest(makeValidBody()) as never);

    const sentBody = JSON.parse((fetchSpy.mock.calls as any)[0][1].body as string);
    expect(sentBody).not.toHaveProperty("finetune_steps");
  });

  it("does not include finetune_steps when 0", async () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, json: async () => ({}) })
    );
    vi.stubGlobal("fetch", fetchSpy);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    await POST(makeRequest(makeValidBody({ finetune_steps: 0 })) as never);

    const sentBody = JSON.parse((fetchSpy.mock.calls as any)[0][1].body as string);
    expect(sentBody).not.toHaveProperty("finetune_steps");
  });

  // Verify correct Nixtla API endpoint is called
  it("calls the correct Nixtla API endpoint", async () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({ ok: true, json: async () => ({}) })
    );
    vi.stubGlobal("fetch", fetchSpy);

    const { POST } = await import("@/app/api/timegpt/forecast/route");
    await POST(makeRequest(makeValidBody()) as never);

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.nixtla.io/v2/forecast",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-api-key",
          "Content-Type": "application/json",
        }),
      })
    );
  });
});
