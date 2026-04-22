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

const VALID_USER_ID = "12345";

function makeRequest(method: string, body?: unknown): Request {
  return new Request(`http://localhost/api/admin/users/${VALID_USER_ID}/keys`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: "Bearer token" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

// Helper to build a supabase-style .from() chain with configurable results per table
function setupFromMock(config: Record<string, { data?: unknown; error?: unknown }>) {
  mockFrom.mockImplementation((table: string) => {
    const result = config[table] ?? { data: null, error: null };

    // Logs table for audit
    if (table === "logs") {
      return { insert: vi.fn(() => Promise.resolve({ error: null })) };
    }

    // Generic chain that handles all patterns: select().eq().single(), select().eq().limit().single()
    const single = vi.fn(() => Promise.resolve(result));
    const limit = vi.fn(() => ({ single }));
    const order = vi.fn(() => Promise.resolve(result));
    const eq = vi.fn(() => ({ single, limit, order, eq: vi.fn(() => ({ single })) }));
    const select = vi.fn(() => ({ eq }));
    const insert = vi.fn(() => ({ select: vi.fn(() => ({ single })) }));
    const update = vi.fn(() => ({ eq: vi.fn(() => ({ select: vi.fn(() => ({ single })) })) }));

    return { select, insert, update };
  });
}

describe("Admin Keys API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  describe("Auth", () => {
    it("returns 403 for non-admin users", async () => {
      mockAuth("user@gmail.com");
      setupFromMock({});

      const { PATCH } = await import("@/app/api/admin/users/[id]/keys/route");
      const res = await PATCH(
        makeRequest("PATCH", { keyId: "k1", status: "inactive" }),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(403);
    });

    it("returns 403 when not authenticated", async () => {
      mockGetAuthenticatedClient.mockResolvedValue(null);
      setupFromMock({});

      const { GET } = await import("@/app/api/admin/users/[id]/keys/route");
      const res = await GET(
        makeRequest("GET"),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(403);
    });
  });

  describe("PATCH - ownership verification", () => {
    it("returns 400 when no keyId provided", async () => {
      mockAuth();
      setupFromMock({
        users_teams: { data: { team: "team-1" }, error: null },
      });

      const { PATCH } = await import("@/app/api/admin/users/[id]/keys/route");
      const res = await PATCH(
        makeRequest("PATCH", { status: "inactive" }),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(400);
    });

    it("returns 400 when user has no team", async () => {
      mockAuth();
      setupFromMock({
        users_teams: { data: null, error: { code: "PGRST116" } },
      });

      const { PATCH } = await import("@/app/api/admin/users/[id]/keys/route");
      const res = await PATCH(
        makeRequest("PATCH", { keyId: "k1", status: "inactive" }),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(400);
    });

    it("rejects PATCH when key belongs to a different team", async () => {
      mockAuth();

      // We need specific chain behavior per table AND per call
      let keysCalled = false;
      mockFrom.mockImplementation((table: string) => {
        if (table === "logs") {
          return { insert: vi.fn(() => Promise.resolve({ error: null })) };
        }
        if (table === "users_teams") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                limit: vi.fn(() => ({
                  single: vi.fn(() => Promise.resolve({ data: { team: "team-123" }, error: null })),
                })),
              })),
            })),
          };
        }
        if (table === "keys") {
          if (!keysCalled) {
            keysCalled = true;
            // First call: lookup the key to verify team ownership
            return {
              select: vi.fn(() => ({
                eq: vi.fn(() => ({
                  single: vi.fn(() =>
                    Promise.resolve({ data: { id: "k1", team: "team-OTHER" }, error: null })
                  ),
                })),
              })),
            };
          }
        }
        // fallback
        const single = vi.fn(() => Promise.resolve({ data: null, error: null }));
        return { select: vi.fn(() => ({ eq: vi.fn(() => ({ single })) })) };
      });

      const { PATCH } = await import("@/app/api/admin/users/[id]/keys/route");
      const res = await PATCH(
        makeRequest("PATCH", { keyId: "k1", status: "inactive" }),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(403);
      expect((res as any).data).toEqual({ error: "Key does not belong to this user's team" });
    });

    it("returns 400 for invalid status value", async () => {
      mockAuth();

      mockFrom.mockImplementation((table: string) => {
        if (table === "logs") return { insert: vi.fn(() => Promise.resolve({ error: null })) };
        if (table === "users_teams") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                limit: vi.fn(() => ({
                  single: vi.fn(() => Promise.resolve({ data: { team: "t1" }, error: null })),
                })),
              })),
            })),
          };
        }
        if (table === "keys") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn(() => Promise.resolve({ data: { id: "k1", team: "t1" }, error: null })),
              })),
            })),
          };
        }
        return { select: vi.fn(() => ({ eq: vi.fn(() => ({ single: vi.fn() })) })) };
      });

      const { PATCH } = await import("@/app/api/admin/users/[id]/keys/route");
      const res = await PATCH(
        makeRequest("PATCH", { keyId: "k1", status: "deleted" }),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(400);
      expect((res as any).data).toEqual({ error: "status must be 'active' or 'inactive'" });
    });
  });

  describe("POST - create key", () => {
    it("returns 400 when name is missing", async () => {
      mockAuth();
      setupFromMock({
        users_teams: { data: { team: "t1" }, error: null },
      });

      const { POST } = await import("@/app/api/admin/users/[id]/keys/route");
      const res = await POST(
        makeRequest("POST", {}),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(400);
    });
  });
});
