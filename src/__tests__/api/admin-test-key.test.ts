import { describe, it, expect, vi, beforeEach } from "vitest";

// ---------- mock state ----------
const mockFrom = vi.fn();
const mockClient = { from: mockFrom };

const mockGetAuthenticatedClient = vi.fn();

vi.mock("next/server", () => ({
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => ({
      data,
      status: init?.status ?? 200,
      json: async () => data,
    }),
  },
}));

vi.mock("@/shared/lib/supabase/server", () => ({
  getAuthenticatedClient: (...args: unknown[]) => mockGetAuthenticatedClient(...args),
  createServiceClient: () => mockClient,
}));

function mockAuth(email = "admin@nixtla.io") {
  mockGetAuthenticatedClient.mockResolvedValue({
    user: { id: "admin-1", email },
  });
}

function makeRequest(body?: unknown): Request {
  return new Request("http://localhost/api/admin/test-key", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function setupKeyLookup(key: { value: string; status: string } | null) {
  const single = vi.fn(() =>
    Promise.resolve(key ? { data: key, error: null } : { data: null, error: { code: "PGRST116" } })
  );
  const eq = vi.fn(() => ({ single }));
  const select = vi.fn(() => ({ eq }));
  mockFrom.mockImplementation(() => ({ select }));
}

describe("Admin Test Key API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("returns 403 for non-admin users", async () => {
    mockAuth("user@gmail.com");
    setupKeyLookup(null);

    const { POST } = await import("@/app/api/admin/test-key/route");
    const res = await POST(makeRequest({ keyId: "k1" }));
    expect(res!.status).toBe(403);
  });

  it("returns 400 when keyId is missing", async () => {
    mockAuth();
    setupKeyLookup(null);

    const { POST } = await import("@/app/api/admin/test-key/route");
    const res = await POST(makeRequest({}));
    expect(res!.status).toBe(400);
    expect((res as any).data.error).toBe("keyId is required");
  });

  it("returns 404 when key not found", async () => {
    mockAuth();
    setupKeyLookup(null);

    const { POST } = await import("@/app/api/admin/test-key/route");
    const res = await POST(makeRequest({ keyId: "nonexistent" }));
    expect(res!.status).toBe(404);
  });

  it("returns 422 for inactive keys", async () => {
    mockAuth();
    setupKeyLookup({ value: "nixak-123", status: "inactive" });

    const { POST } = await import("@/app/api/admin/test-key/route");
    const res = await POST(makeRequest({ keyId: "k1" }));
    expect(res!.status).toBe(422);
    expect((res as any).data.body.error).toContain("inactive");
  });

  it("calls validate endpoint by default for active key", async () => {
    mockAuth();
    setupKeyLookup({ value: "nixak-abc", status: "active" });

    const mockFetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ valid: true }), {
        status: 200,
        statusText: "OK",
        headers: { "content-type": "application/json" },
      })
    );

    const { POST } = await import("@/app/api/admin/test-key/route");
    const res = await POST(makeRequest({ keyId: "k1", mode: "validate" }));
    expect(res!.status).toBe(200);
    expect((res as any).data.status).toBe(200);

    // Verify it called the validate endpoint
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/validate_api_key"),
      expect.objectContaining({ method: "GET" })
    );
    mockFetch.mockRestore();
  });

  it("calls forecast endpoint when mode is forecast", async () => {
    mockAuth();
    setupKeyLookup({ value: "nixak-abc", status: "active" });

    const mockFetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ forecast: [1, 2, 3] }), {
        status: 200,
        statusText: "OK",
        headers: { "content-type": "application/json" },
      })
    );

    const { POST } = await import("@/app/api/admin/test-key/route");
    const res = await POST(makeRequest({ keyId: "k1", mode: "forecast" }));
    expect(res!.status).toBe(200);
    expect((res as any).data.status).toBe(200);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/forecast"),
      expect.objectContaining({ method: "POST" })
    );
    mockFetch.mockRestore();
  });
});
