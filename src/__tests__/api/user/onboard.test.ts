import { describe, it, expect, vi, beforeEach } from "vitest";

// ---------- shared mock state ----------
const mockFrom = vi.fn();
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

const mockServiceFrom = vi.fn();
const mockServiceClient = { from: mockServiceFrom };

vi.mock("@/shared/lib/supabase/server", () => ({
  getAuthenticatedClient: (...args: unknown[]) =>
    mockGetAuthenticatedClient(...args),
  createServiceClient: () => mockServiceClient,
}));

// Mock validation — pass through to real implementation
vi.mock("@/shared/lib/validation", async () => {
  const actual = await vi.importActual("@/shared/lib/validation");
  return actual;
});

// We mock the query helpers so we can control their return values
const mockGetUserByEmail = vi.fn();
const mockCreateUser = vi.fn();
const mockCreateTeam = vi.fn();
const mockAddUserToTeam = vi.fn();
const mockGetUserTeams = vi.fn();

vi.mock("@/shared/lib/supabase/queries", () => ({
  getUserByEmail: (...args: unknown[]) => mockGetUserByEmail(...args),
  createUser: (...args: unknown[]) => mockCreateUser(...args),
  createTeam: (...args: unknown[]) => mockCreateTeam(...args),
  addUserToTeam: (...args: unknown[]) => mockAddUserToTeam(...args),
  getUserTeams: (...args: unknown[]) => mockGetUserTeams(...args),
  DEFAULT_RATE_LIMIT_MONTH: 10_000,
  DEFAULT_RATE_LIMIT_MINUTE: 10_000,
  DEFAULT_REVERT_LIMIT_MONTH: 0,
}));

// ---------- import route after mocks ----------
import { POST } from "@/app/api/user/onboard/route";

// ---------- helpers ----------
function makeRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/user/onboard", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const authenticatedUser = {
  id: "auth-user-1",
  email: "ada@nixtla.io",
  aud: "authenticated",
};

// ---------- tests ----------
describe("POST /api/user/onboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: authenticated as ada@nixtla.io
    mockGetAuthenticatedClient.mockResolvedValue({
      user: authenticatedUser,
      client: mockClient,
    });
    // Mock service client chain for rate_limit_overrides insert
    mockServiceFrom.mockReturnValue({
      insert: vi.fn().mockResolvedValue({ error: null }),
    });
  });

  it("returns 401 when not authenticated", async () => {
    mockGetAuthenticatedClient.mockResolvedValue(null);

    const response = await POST(makeRequest({ email: "ada@nixtla.io" }));
    expect(response.status).toBe(401);

    const data = await response.json();
    expect(data.error).toBe("Authentication required");
  });

  it("returns 403 when authenticated email does not match request email", async () => {
    const response = await POST(
      makeRequest({ email: "someone-else@nixtla.io" })
    );
    expect(response.status).toBe(403);

    const data = await response.json();
    expect(data.error).toBe("Email does not match authenticated user");
  });

  it("returns 400 when email is missing", async () => {
    const response = await POST(makeRequest({}));
    expect(response.status).toBe(400);

    const data = await response.json();
    expect(data.error).toBe("Email is required");
  });

  it("returns existing user with isNew: false", async () => {
    const existingUser = {
      id: "user-1",
      email: "ada@nixtla.io",
      name: "Ada",
    };
    const existingTeam = { id: "team-1", name: "Personal" };

    mockGetUserByEmail.mockResolvedValue(existingUser);
    mockGetUserTeams.mockResolvedValue([
      { team: "team-1", teams: existingTeam },
    ]);

    const response = await POST(makeRequest({ email: "ada@nixtla.io" }));
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.isNew).toBe(false);
    expect(data.user).toEqual(existingUser);
    expect(data.team).toEqual(existingTeam);

    // Should NOT create anything
    expect(mockCreateUser).not.toHaveBeenCalled();
    expect(mockCreateTeam).not.toHaveBeenCalled();
    expect(mockAddUserToTeam).not.toHaveBeenCalled();
  });

  it("returns team: null when existing user's team join has no teams field", async () => {
    const existingUser = {
      id: "user-1",
      email: "ada@nixtla.io",
      name: "Ada",
    };

    mockGetUserByEmail.mockResolvedValue(existingUser);
    // teams join returns an entry without a .teams property
    mockGetUserTeams.mockResolvedValue([{ team: "team-1" }]);

    const response = await POST(makeRequest({ email: "ada@nixtla.io" }));
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.isNew).toBe(false);
    expect(data.team).toBeNull();
  });

  it("creates new user, team, and link with isNew: true", async () => {
    const newUser = { id: "user-2", email: "ada@nixtla.io", name: "Ada" };
    const newTeam = {
      id: "team-2",
      name: "Personal",
      rate_limit_month: 10_000,
      rate_limit_minute: 10_000,
    };

    mockGetUserByEmail.mockResolvedValue(null);
    mockCreateUser.mockResolvedValue(newUser);
    mockCreateTeam.mockResolvedValue(newTeam);
    mockAddUserToTeam.mockResolvedValue({
      user: "user-2",
      team: "team-2",
    });

    const response = await POST(
      makeRequest({ email: "ada@nixtla.io", name: "Ada" })
    );
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.isNew).toBe(true);
    expect(data.user).toEqual(newUser);
    expect(data.team).toEqual(newTeam);

    // Verify helpers called with service client (bypasses RLS)
    expect(mockCreateUser).toHaveBeenCalledWith(
      mockServiceClient,
      "ada@nixtla.io",
      "Ada"
    );
    expect(mockCreateTeam).toHaveBeenCalledWith(
      mockServiceClient,
      "Personal",
      10_000,
      10_000
    );
    expect(mockAddUserToTeam).toHaveBeenCalledWith(
      mockServiceClient,
      "user-2",
      "team-2",
      "admin"
    );
  });

  it("creates team for existing user with no teams (partial failure recovery)", async () => {
    const existingUser = {
      id: "user-3",
      email: "ada@nixtla.io",
      name: "Ada",
    };
    const recoveredTeam = {
      id: "team-3",
      name: "Personal",
      rate_limit_month: 10_000,
      rate_limit_minute: 10_000,
    };

    mockGetUserByEmail.mockResolvedValue(existingUser);
    mockGetUserTeams.mockResolvedValue([]);
    mockCreateTeam.mockResolvedValue(recoveredTeam);
    mockAddUserToTeam.mockResolvedValue({ user: "user-3", team: "team-3" });

    const response = await POST(makeRequest({ email: "ada@nixtla.io" }));
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.isNew).toBe(false);
    expect(data.team).toEqual(recoveredTeam);

    // Should create team and link for recovery
    expect(mockCreateTeam).toHaveBeenCalledWith(
      mockServiceClient,
      "Personal",
      10_000,
      10_000
    );
    expect(mockAddUserToTeam).toHaveBeenCalledWith(
      mockServiceClient,
      "user-3",
      "team-3",
      "admin"
    );
  });

  it("returns 500 on unexpected error", async () => {
    mockGetUserByEmail.mockRejectedValue(new Error("DB connection failed"));

    const response = await POST(makeRequest({ email: "ada@nixtla.io" }));
    expect(response.status).toBe(500);

    const data = await response.json();
    expect(data.error).toBe("Internal server error");
  });

  it("creates user without name when name is not provided", async () => {
    const newUser = { id: "user-4", email: "ada@nixtla.io", name: null };
    const newTeam = { id: "team-4", name: "Personal" };

    mockGetUserByEmail.mockResolvedValue(null);
    mockCreateUser.mockResolvedValue(newUser);
    mockCreateTeam.mockResolvedValue(newTeam);
    mockAddUserToTeam.mockResolvedValue({
      user: "user-4",
      team: "team-4",
    });

    const response = await POST(makeRequest({ email: "ada@nixtla.io" }));
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.isNew).toBe(true);

    // name should be passed as undefined (not provided in body)
    // Route uses serviceClient for all DB operations
    expect(mockCreateUser).toHaveBeenCalledWith(
      mockServiceClient,
      "ada@nixtla.io",
      undefined
    );
  });
});
