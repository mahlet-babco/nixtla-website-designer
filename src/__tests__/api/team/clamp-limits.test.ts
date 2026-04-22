import { describe, it, expect, vi, beforeEach } from "vitest";

// ---------- mock state ----------
const mockGetAuthenticatedUser = vi.fn();

const mockSingle = vi.fn();
const mockLimit = vi.fn(() => ({ single: mockSingle }));
const mockEq = vi.fn(() => ({ single: mockSingle, limit: mockLimit }));
const mockSelect = vi.fn(() => ({ eq: mockEq }));
const mockUpdateEq = vi.fn();
const mockUpdate = vi.fn(() => ({ eq: mockUpdateEq }));
const mockFrom = vi.fn(() => ({
  select: mockSelect,
  update: mockUpdate,
}));
const mockClient = { from: mockFrom };

// ---------- module mocks ----------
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
  getAuthenticatedUser: (...args: unknown[]) =>
    mockGetAuthenticatedUser(...args),
  createServiceClient: () => mockClient,
}));

// ---------- import route after mocks ----------
import { POST } from "@/app/api/team/clamp-limits/route";

// ---------- helpers ----------
function makeRequest() {
  return new Request("http://localhost/api/team/clamp-limits", {
    method: "POST",
  });
}

// ---------- tests ----------
describe("POST /api/team/clamp-limits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ========== 1. 401 when user is null ==========
  it("returns 401 when not authenticated (user is null)", async () => {
    mockGetAuthenticatedUser.mockResolvedValue(null);

    const response = await POST(makeRequest());
    expect(response.status).toBe(401);

    const data = await response.json();
    expect(data.error).toBe("Unauthorized");
  });

  // ========== 2. 401 when user has no email ==========
  it("returns 401 when user has no email", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({ id: "user-1" });

    const response = await POST(makeRequest());
    expect(response.status).toBe(401);

    const data = await response.json();
    expect(data.error).toBe("Unauthorized");
  });

  // ========== 3. 404 when user not found (userError) ==========
  it("returns 404 when user lookup returns an error", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });
    mockSingle.mockResolvedValue({
      data: null,
      error: { message: "DB error" },
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("User not found");

    expect(mockFrom).toHaveBeenCalledWith("users");
    expect(mockSelect).toHaveBeenCalledWith("id");
    expect(mockEq).toHaveBeenCalledWith("email", "ada@nixtla.io");
  });

  // ========== 4. 404 when user not found (userData null) ==========
  it("returns 404 when user data is null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });
    mockSingle.mockResolvedValue({ data: null, error: null });

    const response = await POST(makeRequest());
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("User not found");
  });

  // ========== 5. 404 when no team link (teamLinkError) ==========
  it("returns 404 when team link lookup returns an error", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    // First call: users table -> success
    // Second call: users_teams table -> error
    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      return Promise.resolve({
        data: null,
        error: { message: "Team link error" },
      });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("No team found");

    expect(mockFrom).toHaveBeenCalledWith("users_teams");
    expect(mockSelect).toHaveBeenCalledWith("team");
    expect(mockEq).toHaveBeenCalledWith("user", "user-1");
  });

  // ========== 6. 404 when no team link (teamLink null) ==========
  it("returns 404 when team link data is null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("No team found");
  });

  // ========== 7. 404 when team not found (teamError) ==========
  it("returns 404 when team lookup returns an error", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({
        data: null,
        error: { message: "Team error" },
      });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Team not found");

    expect(mockFrom).toHaveBeenCalledWith("teams");
    expect(mockSelect).toHaveBeenCalledWith(
      "id, rate_limit_month, rate_limit_minute"
    );
    expect(mockEq).toHaveBeenCalledWith("id", "team-1");
  });

  // ========== 8. 404 when team not found (teamData null) ==========
  it("returns 404 when team data is null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Team not found");
  });

  // ========== 9. Clamp when minute > month (successful update) ==========
  it("clamps rate_limit_minute to rate_limit_month when minute > month", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({
        data: {
          id: "team-1",
          rate_limit_month: 100,
          rate_limit_minute: 500,
        },
        error: null,
      });
    });

    mockUpdateEq.mockResolvedValue({ error: null });

    const response = await POST(makeRequest());
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.clamped).toBe(true);
    expect(data.rate_limit_minute).toBe(100);

    // Verify the update call
    expect(mockFrom).toHaveBeenCalledWith("teams");
    expect(mockUpdate).toHaveBeenCalledWith({ rate_limit_minute: 100 });
    expect(mockUpdateEq).toHaveBeenCalledWith("id", "team-1");
  });

  // ========== 10. No clamp when minute <= month ==========
  it("returns clamped: false when minute <= month", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({
        data: {
          id: "team-1",
          rate_limit_month: 500,
          rate_limit_minute: 100,
        },
        error: null,
      });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.clamped).toBe(false);

    // Should NOT call update
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  // ========== 11. No clamp when minute is null ==========
  it("returns clamped: false when rate_limit_minute is null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({
        data: {
          id: "team-1",
          rate_limit_month: 500,
          rate_limit_minute: null,
        },
        error: null,
      });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.clamped).toBe(false);

    expect(mockUpdate).not.toHaveBeenCalled();
  });

  // ========== 12. No clamp when month is null ==========
  it("returns clamped: false when rate_limit_month is null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({
        data: {
          id: "team-1",
          rate_limit_month: null,
          rate_limit_minute: 100,
        },
        error: null,
      });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.clamped).toBe(false);

    expect(mockUpdate).not.toHaveBeenCalled();
  });

  // ========== 13. 500 when update throws error ==========
  it("returns 500 when update returns an error", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({
        data: {
          id: "team-1",
          rate_limit_month: 100,
          rate_limit_minute: 500,
        },
        error: null,
      });
    });

    const updateError = { message: "Update failed", code: "42501" };
    mockUpdateEq.mockResolvedValue({ error: updateError });

    const response = await POST(makeRequest());
    expect(response.status).toBe(500);

    const data = await response.json();
    expect(data.error).toBe("Internal server error");

    expect(consoleSpy).toHaveBeenCalledWith(
      "Team clamp-limits error:",
      updateError
    );

    consoleSpy.mockRestore();
  });

  // ========== 14. 500 on unexpected error (catch block) ==========
  it("returns 500 on unexpected error in catch block", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const unexpectedError = new Error("Connection refused");
    mockGetAuthenticatedUser.mockRejectedValue(unexpectedError);

    const response = await POST(makeRequest());
    expect(response.status).toBe(500);

    const data = await response.json();
    expect(data.error).toBe("Internal server error");

    expect(consoleSpy).toHaveBeenCalledWith(
      "Team clamp-limits error:",
      unexpectedError
    );

    consoleSpy.mockRestore();
  });

  // ========== Edge case: both limits are equal ==========
  it("returns clamped: false when minute equals month", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({
        data: {
          id: "team-1",
          rate_limit_month: 100,
          rate_limit_minute: 100,
        },
        error: null,
      });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.clamped).toBe(false);

    expect(mockUpdate).not.toHaveBeenCalled();
  });

  // ========== Edge case: both limits are null ==========
  it("returns clamped: false when both limits are null", async () => {
    mockGetAuthenticatedUser.mockResolvedValue({
      id: "auth-1",
      email: "ada@nixtla.io",
    });

    let callCount = 0;
    mockSingle.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({ data: { id: "user-1" }, error: null });
      }
      if (callCount === 2) {
        return Promise.resolve({ data: { team: "team-1" }, error: null });
      }
      return Promise.resolve({
        data: {
          id: "team-1",
          rate_limit_month: null,
          rate_limit_minute: null,
        },
        error: null,
      });
    });

    const response = await POST(makeRequest());
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.clamped).toBe(false);

    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
