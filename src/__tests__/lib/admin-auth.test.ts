import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthenticatedClient = vi.fn();
const mockFrom = vi.fn();
const mockClient = { from: mockFrom };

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
  getAuthenticatedClient: (...args: unknown[]) =>
    mockGetAuthenticatedClient(...args),
  createServiceClient: () => mockClient,
}));

describe("admin-auth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("requireAdmin", () => {
    it("returns auth object for @nixtla.io users", async () => {
      mockGetAuthenticatedClient.mockResolvedValue({
        user: { id: "u1", email: "admin@nixtla.io" },
      });

      const { requireAdmin, isAdminError } =
        await import("@/shared/lib/admin-auth");
      const result = await requireAdmin(new Request("http://localhost"));
      expect(isAdminError(result)).toBe(false);
      if (!isAdminError(result)) {
        expect(result.user.email).toBe("admin@nixtla.io");
        expect(result.client).toBe(mockClient);
      }
    });

    it("returns 403 for non-nixtla email", async () => {
      mockGetAuthenticatedClient.mockResolvedValue({
        user: { id: "u2", email: "hacker@evil.com" },
      });

      const { requireAdmin, isAdminError } =
        await import("@/shared/lib/admin-auth");
      const result = await requireAdmin(new Request("http://localhost"));
      expect(isAdminError(result)).toBe(true);
      if (isAdminError(result)) {
        expect(result.status).toBe(403);
      }
    });

    it("returns 403 when not authenticated", async () => {
      mockGetAuthenticatedClient.mockResolvedValue(null);

      const { requireAdmin, isAdminError } =
        await import("@/shared/lib/admin-auth");
      const result = await requireAdmin(new Request("http://localhost"));
      expect(isAdminError(result)).toBe(true);
    });

    it("returns 403 when user has no email", async () => {
      mockGetAuthenticatedClient.mockResolvedValue({
        user: { id: "u3", email: undefined },
      });

      const { requireAdmin, isAdminError } =
        await import("@/shared/lib/admin-auth");
      const result = await requireAdmin(new Request("http://localhost"));
      expect(isAdminError(result)).toBe(true);
    });
  });

  describe("auditLog", () => {
    it("writes to the logs table and does not throw on failure", async () => {
      mockFrom.mockReturnValue({
        insert: vi.fn(() => Promise.resolve({ error: null })),
      });

      const { auditLog } = await import("@/shared/lib/admin-auth");
      await expect(
        auditLog({
          admin_email: "admin@nixtla.io",
          action: "key_created",
          target_user_id: "u1",
          details: { key_id: "k1" },
        })
      ).resolves.not.toThrow();

      expect(mockFrom).toHaveBeenCalledWith("logs");
    });

    it("swallows errors from the logs table", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      mockFrom.mockReturnValue({
        insert: vi.fn(() => Promise.reject(new Error("DB down"))),
      });

      const { auditLog } = await import("@/shared/lib/admin-auth");
      await expect(
        auditLog({ admin_email: "a@nixtla.io", action: "test" })
      ).resolves.not.toThrow();

      consoleSpy.mockRestore();
    });
  });
});
