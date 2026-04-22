import { describe, it, expect, vi, beforeEach } from "vitest";

// ---------- shared mock state ----------
// Chain builders for keys table
const mockInsertSelect = vi.fn();
const mockInsert = vi.fn(() => ({
  select: () => ({ single: mockInsertSelect }),
}));

const mockUpdateSelectSingle = vi.fn();
const mockUpdateSelect = vi.fn(() => ({ single: mockUpdateSelectSingle }));
const mockUpdateEq = vi.fn(() => ({ select: mockUpdateSelect }));
const mockUpdate = vi.fn(() => ({ eq: mockUpdateEq }));

// Chain builders for keys select (fetch key by id)
const mockKeySelectSingle = vi.fn();
const mockKeySelectEq = vi.fn(() => ({ single: mockKeySelectSingle }));
const mockKeySelect = vi.fn(() => ({ eq: mockKeySelectEq }));

// Chain builder for users_teams membership check
const mockMembershipSingle = vi.fn();
const mockMembershipEqTeam = vi.fn(() => ({
  single: mockMembershipSingle,
}));
const mockMembershipEqUser = vi.fn(() => ({ eq: mockMembershipEqTeam }));
const mockMembershipSelect = vi.fn(() => ({ eq: mockMembershipEqUser }));

// Chain builder for teams table (fetch team limits)
const mockTeamSelectSingle = vi.fn();
const mockTeamSelectEq = vi.fn(() => ({ single: mockTeamSelectSingle }));
const mockTeamSelect = vi.fn(() => ({ eq: mockTeamSelectEq }));

const mockFrom = vi.fn((table: string) => {
  if (table === "keys") {
    return {
      insert: mockInsert,
      update: mockUpdate,
      select: mockKeySelect,
    };
  }
  if (table === "users_teams") {
    return { select: mockMembershipSelect };
  }
  if (table === "teams") {
    return { select: mockTeamSelect };
  }
  return {};
});
const mockClient = { from: mockFrom };

// ---------- auth mock ----------
const mockGetAuthenticatedClient = vi.fn();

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
  getAuthenticatedClient: (...args: unknown[]) =>
    mockGetAuthenticatedClient(...args),
}));

// Mock getUserIdByEmail
const mockGetUserIdByEmail = vi.fn();

vi.mock("@/shared/lib/supabase/queries", () => ({
  getUserIdByEmail: (...args: unknown[]) => mockGetUserIdByEmail(...args),
}));

// Mock crypto.randomBytes to produce deterministic output
vi.mock("crypto", () => ({
  default: {
    randomBytes: (size: number) => ({
      toString: () => "a".repeat(size * 2), // each byte = 2 hex chars
    }),
  },
}));

const VALID_KEY_ID = "12345";

const authenticatedUser = {
  id: "auth-user-1",
  email: "ada@nixtla.io",
  aud: "authenticated",
};

const defaultTeamLimits = {
  rate_limit_month: 10000,
  rate_limit_minute: 200,
};

// ---------- helpers ----------
function setupAuthenticatedMembership() {
  mockGetAuthenticatedClient.mockResolvedValue({
    user: authenticatedUser,
    client: mockClient,
  });
  mockGetUserIdByEmail.mockResolvedValue("user-1");
  mockMembershipSingle.mockResolvedValue({
    data: { user: "user-1" },
    error: null,
  });
  // Default team limits
  mockTeamSelectSingle.mockResolvedValue({
    data: defaultTeamLimits,
    error: null,
  });
}

// ---------- tests ----------
describe("POST /api/keys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupAuthenticatedMembership();
  });

  it("returns 401 when not authenticated", async () => {
    mockGetAuthenticatedClient.mockResolvedValue(null);

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-1" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(401);

    const data = await response.json();
    expect(data.error).toBe("Authentication required");
  });

  it("returns 403 when user is not found in database", async () => {
    mockGetUserIdByEmail.mockResolvedValue(null);

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-1", name: "Test Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(403);

    const data = await response.json();
    expect(data.error).toBe("User not found");
  });

  it("returns 403 when user does not belong to team", async () => {
    mockMembershipSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "No rows" },
    });

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-other", name: "Test Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(403);

    const data = await response.json();
    expect(data.error).toBe("You do not have access to this team");
  });

  it("returns 400 when teamId is missing", async () => {
    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("teamId is required");
  });

  it("returns 400 when name is missing", async () => {
    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-1" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("name is required");
  });

  it("creates a key with nixak- prefix and returns id, value, status", async () => {
    const expectedKey = {
      id: "key-1",
      name: "Test Key",
      value: "nixak-" + "a".repeat(80),
      status: "active",
      rate_limit_month: 10000,
      rate_limit_minute: 200,
    };

    mockInsertSelect.mockResolvedValue({ data: expectedKey, error: null });

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-1", name: "Test Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.id).toBe("key-1");
    expect(data.value).toMatch(/^nixak-/);
    expect(data.value).toHaveLength(86); // "nixak-" (6) + 80 hex chars
    expect(data.status).toBe("active");
    expect(data.rate_limit_month).toBe(10000);
    expect(data.rate_limit_minute).toBe(200);

    // Verify insert was called with correct table
    expect(mockFrom).toHaveBeenCalledWith("keys");
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        team: "team-1",
        status: "active",
        value: expect.stringMatching(/^nixak-/),
        rate_limit_month: 10000,
        rate_limit_minute: 200,
      })
    );
  });

  it("creates a key when teamId is a number (bigint from Supabase)", async () => {
    const expectedKey = {
      id: "key-num",
      name: "Numeric Team Key",
      value: "nixak-" + "a".repeat(80),
      status: "active",
      rate_limit_month: 10000,
      rate_limit_minute: 200,
    };

    mockInsertSelect.mockResolvedValue({ data: expectedKey, error: null });

    const { POST } = await import("@/app/api/keys/route");

    // teamId is a number, as Supabase returns bigint IDs
    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: 1267240, name: "Numeric Team Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.id).toBe("key-num");
    expect(data.status).toBe("active");

    // Verify insert was called with the numeric teamId
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        team: 1267240,
        status: "active",
      })
    );
  });

  it("creates a key with default team limits when limits not provided", async () => {
    const expectedKey = {
      id: "key-2",
      name: "Default Limits Key",
      value: "nixak-" + "b".repeat(80),
      status: "active",
      rate_limit_month: 10000,
      rate_limit_minute: 200,
    };

    mockInsertSelect.mockResolvedValue({ data: expectedKey, error: null });

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-1", name: "Default Limits Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.rate_limit_month).toBe(10000);
    expect(data.rate_limit_minute).toBe(200);

    // Verify insert included team limits as defaults
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        rate_limit_month: 10000,
        rate_limit_minute: 200,
      })
    );
  });

  it("creates a key with custom limits clamped to team limits", async () => {
    const expectedKey = {
      id: "key-3",
      name: "Clamped Key",
      value: "nixak-" + "c".repeat(80),
      status: "active",
      rate_limit_month: 5000,
      rate_limit_minute: 200, // clamped from 500 to team's 200
    };

    mockInsertSelect.mockResolvedValue({ data: expectedKey, error: null });

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teamId: "team-1",
        name: "Clamped Key",
        rateLimitMonth: 5000,
        rateLimitMinute: 500, // exceeds team limit of 200
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    // Verify insert was called with clamped values
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        rate_limit_month: 5000,
        rate_limit_minute: 200, // clamped to team limit
      })
    );
  });

  it("returns 500 on database error", async () => {
    mockInsertSelect.mockResolvedValue({
      data: null,
      error: { message: "Insert failed" },
    });

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-1", name: "Test Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(500);

    const data = await response.json();
    expect(data.error).toBe("Internal server error");
  });

  it("returns 404 when team is not found (teamError)", async () => {
    mockTeamSelectSingle.mockResolvedValue({
      data: null,
      error: { message: "Team not found" },
    });

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-nonexistent", name: "Test Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Team not found");
  });

  it("returns 404 when team data is null (no error but no team)", async () => {
    mockTeamSelectSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-ghost", name: "Test Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Team not found");
  });

  it("returns 400 when validateKeyLimits returns a validation error string", async () => {
    const { POST } = await import("@/app/api/keys/route");

    // Pass a string for rateLimitMonth so validateKeyLimits returns an error
    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teamId: "team-1",
        name: "Bad Limits Key",
        rateLimitMonth: "not-a-number",
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toMatch(/rateLimitMonth must be an integer/);
  });

  it("returns 400 when rateLimitMinute exceeds rateLimitMonth after clamping", async () => {
    // Team limits: month=10000, minute=200
    // Request: month=50 (valid, clamped to 50), minute=100 (valid, clamped to 100)
    // After clamping: minute(100) > month(50) → error
    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teamId: "team-1",
        name: "Bad Limits Key",
        rateLimitMonth: 50,
        rateLimitMinute: 100,
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("rateLimitMinute cannot exceed rateLimitMonth");
  });

  it("returns 500 when insert returns null data with no error", async () => {
    mockInsertSelect.mockResolvedValue({
      data: null,
      error: null,
    });

    const { POST } = await import("@/app/api/keys/route");

    const request = new Request("http://localhost/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: "team-1", name: "Ghost Key" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(500);

    const data = await response.json();
    expect(data.error).toBe("Failed to create key");
  });
});

describe("DELETE /api/keys/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupAuthenticatedMembership();
    // Default: key exists and belongs to team-1
    mockKeySelectSingle.mockResolvedValue({
      data: { id: "key-1", team: "team-1" },
      error: null,
    });
  });

  it("returns 401 when not authenticated", async () => {
    mockGetAuthenticatedClient.mockResolvedValue(null);

    const { DELETE } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "DELETE",
    });

    const response = await DELETE(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(401);

    const data = await response.json();
    expect(data.error).toBe("Authentication required");
  });

  it("returns 404 when key does not exist", async () => {
    mockKeySelectSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "No rows" },
    });

    const { DELETE } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/nonexistent", {
      method: "DELETE",
    });

    const response = await DELETE(request, {
      params: Promise.resolve({ id: "99999999" }),
    });
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Key not found");
  });

  it("returns 403 when user does not belong to the key's team", async () => {
    mockMembershipSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "No rows" },
    });

    const { DELETE } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "DELETE",
    });

    const response = await DELETE(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(403);

    const data = await response.json();
    expect(data.error).toBe("You do not have access to this key");
  });

  it("deactivates a key and returns success", async () => {
    mockUpdateSelectSingle.mockResolvedValue({
      data: { id: "key-1" },
      error: null,
    });

    const { DELETE } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "DELETE",
    });

    const response = await DELETE(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.success).toBe(true);

    // Verify update was called correctly
    expect(mockFrom).toHaveBeenCalledWith("keys");
    expect(mockUpdate).toHaveBeenCalledWith({ status: "inactive" });
    expect(mockUpdateEq).toHaveBeenCalledWith("id", VALID_KEY_ID);
  });

  it("returns 500 on database error during update", async () => {
    mockUpdateSelectSingle.mockResolvedValue({
      data: null,
      error: { message: "Update failed" },
    });

    const { DELETE } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "DELETE",
    });

    const response = await DELETE(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(500);

    const data = await response.json();
    expect(data.error).toBe("Internal server error");
  });

  it("returns 400 when key id is empty", async () => {
    const { DELETE } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/", {
      method: "DELETE",
    });

    const response = await DELETE(request, {
      params: Promise.resolve({ id: "" }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("key ID is required");
  });

  it("returns 403 when user is not found in database", async () => {
    mockGetUserIdByEmail.mockResolvedValue(null);

    const { DELETE } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "DELETE",
    });

    const response = await DELETE(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(403);

    const data = await response.json();
    expect(data.error).toBe("User not found");

    // Restore for subsequent tests
    mockGetUserIdByEmail.mockResolvedValue("user-1");
  });

  it("returns 404 when update returns no record", async () => {
    mockUpdateSelectSingle.mockResolvedValue({ data: null, error: null });

    const { DELETE } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "DELETE",
    });

    const response = await DELETE(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Key not found");
  });
});

describe("PATCH /api/keys/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupAuthenticatedMembership();
    // Default: key exists with current limits
    mockKeySelectSingle.mockResolvedValue({
      data: {
        id: "key-1",
        team: "team-1",
        rate_limit_month: 10000,
        rate_limit_minute: 200,
      },
      error: null,
    });
  });

  it("returns 401 when not authenticated", async () => {
    mockGetAuthenticatedClient.mockResolvedValue(null);

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Updated Key" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(401);

    const data = await response.json();
    expect(data.error).toBe("Authentication required");
  });

  it("returns 404 when key does not exist", async () => {
    mockKeySelectSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "No rows" },
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/nonexistent", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Updated Key" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: "99999999" }),
    });
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Key not found");
  });

  it("returns 403 when user does not belong to the key's team", async () => {
    mockMembershipSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "No rows" },
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Updated Key" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(403);

    const data = await response.json();
    expect(data.error).toBe("You do not have access to this key");
  });

  it("returns 403 when user is not found in database", async () => {
    mockGetUserIdByEmail.mockResolvedValue(null);

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Updated Key" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(403);

    const data = await response.json();
    expect(data.error).toBe("User not found");
  });

  it("updates name only", async () => {
    mockUpdateSelectSingle.mockResolvedValue({
      data: {
        id: "key-1",
        name: "New Name",
        rate_limit_month: 10000,
        rate_limit_minute: 200,
      },
      error: null,
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "New Name" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.name).toBe("New Name");
    expect(data.id).toBe("key-1");

    // Verify update was called with name only
    expect(mockUpdate).toHaveBeenCalledWith({ name: "New Name" });
  });

  it("updates limits clamped to team limits", async () => {
    mockUpdateSelectSingle.mockResolvedValue({
      data: {
        id: "key-1",
        name: "Test Key",
        rate_limit_month: 5000,
        rate_limit_minute: 200, // clamped from 500 to 200
      },
      error: null,
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rateLimitMonth: 5000,
        rateLimitMinute: 500, // exceeds team limit of 200
      }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(200);

    // Verify update was called with clamped values
    expect(mockUpdate).toHaveBeenCalledWith({
      rate_limit_month: 5000,
      rate_limit_minute: 200, // clamped to team limit
    });
  });

  it("updates both name and limits", async () => {
    mockUpdateSelectSingle.mockResolvedValue({
      data: {
        id: "key-1",
        name: "Renamed Key",
        rate_limit_month: 3000,
        rate_limit_minute: 100,
      },
      error: null,
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Renamed Key",
        rateLimitMonth: 3000,
        rateLimitMinute: 100,
      }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.name).toBe("Renamed Key");
    expect(data.rate_limit_month).toBe(3000);
    expect(data.rate_limit_minute).toBe(100);

    // Verify update was called with all fields
    expect(mockUpdate).toHaveBeenCalledWith({
      name: "Renamed Key",
      rate_limit_month: 3000,
      rate_limit_minute: 100,
    });
  });

  it("returns 400 when no valid fields to update", async () => {
    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("No valid fields to update");
  });

  it("returns 400 when name is not a string (e.g. number)", async () => {
    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: 123 }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("name must be a non-empty string");
  });

  it("returns 400 when name is empty string", async () => {
    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("name must be a non-empty string");
  });

  it("returns 400 when rateLimitMonth is invalid", async () => {
    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rateLimitMonth: "not-a-number" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("rateLimitMonth must be an integer between 0 and 10000000");
  });

  it("returns 400 when rateLimitMinute is negative", async () => {
    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rateLimitMinute: -5 }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("rateLimitMinute must be an integer between 0 and 10000");
  });

  it("returns 500 on database error during update", async () => {
    mockUpdateSelectSingle.mockResolvedValue({
      data: null,
      error: { message: "Update failed" },
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Updated Key" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(500);

    const data = await response.json();
    expect(data.error).toBe("Internal server error");
  });

  it("returns 400 when key id is empty", async () => {
    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Updated Key" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: "" }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("key ID is required");
  });

  it("returns 404 when team is not found during limit update", async () => {
    // Team lookup returns error when PATCH tries to fetch team limits
    mockTeamSelectSingle.mockResolvedValue({
      data: null,
      error: { message: "Team not found" },
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rateLimitMonth: 5000 }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Team not found");
  });

  it("returns 404 when team data is null during limit update", async () => {
    mockTeamSelectSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rateLimitMinute: 100 }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Team not found");
  });

  it("returns 404 when PATCH update returns null data with no error", async () => {
    mockUpdateSelectSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Ghost Update" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(404);

    const data = await response.json();
    expect(data.error).toBe("Key not found");
  });

  it("returns 400 when PATCH validateKeyLimits returns a validation error", async () => {
    const { PATCH } = await import("@/app/api/keys/[id]/route");

    // Pass a string for rateLimitMonth so validateKeyLimits returns an error
    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rateLimitMonth: "not-a-number" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toMatch(/rateLimitMonth must be an integer/);
  });

  it("returns 400 when PATCH body has no valid fields to update", async () => {
    const { PATCH } = await import("@/app/api/keys/[id]/route");

    const request = new Request("http://localhost/api/keys/key-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: VALID_KEY_ID }),
    });
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("No valid fields to update");
  });
});
