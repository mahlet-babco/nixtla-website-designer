import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// ─── Mock data ───────────────────────────────────────────

let mockUseUserTeamReturn = {
  team: {
    id: "team-1",
    name: "Personal",
    rate_limit_month: 50,
    rate_limit_minute: 200,
  },
  loading: false,
  error: null,
  refetch: vi.fn(),
};

let mockUseTeamMembersReturn = {
  members: [
    { user_id: "u-1", email: "test@example.com", role: "member" },
    { user_id: "u-2", email: "admin@example.com", role: "admin" },
  ],
  loading: false,
  error: null,
  refetch: vi.fn(),
};

// ─── Mocks ───────────────────────────────────────────────

vi.mock("@/shared/context/dashboard-data-context", () => ({
  useDashboardData: () => ({
    team: mockUseUserTeamReturn.team,
    teamLoading: mockUseUserTeamReturn.loading,
    teamError: mockUseUserTeamReturn.error,
    refetchTeam: mockUseUserTeamReturn.refetch,
    keys: [],
    keysLoading: false,
    keysError: null,
    createKey: vi.fn(),
    deleteKey: vi.fn(),
    refetchKeys: vi.fn(),
    stats: null,
    dailyUsage: [],
    statsLoading: false,
    statsError: null,
    period: "monthly" as const,
    setPeriod: vi.fn(),
    refetchStats: vi.fn(),
  }),
}));

vi.mock("@/shared/hooks/use-dashboard-data", () => ({
  useTeamMembers: () => mockUseTeamMembersReturn,
}));

vi.mock("@/shared/lib/supabase/auth-context", () => ({
  useAuth: () => ({
    user: { email: "test@example.com" },
    session: {},
    loading: false,
    signOut: vi.fn(),
  }),
}));

// Mock Radix Avatar
vi.mock("@radix-ui/react-avatar", () => {
  const React = require("react");
  return {
    Root: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(
        "div",
        { "data-slot": "avatar", ...props },
        children as React.ReactNode
      ),
    Image: (props: Record<string, unknown>) =>
      React.createElement("img", props),
    Fallback: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(
        "span",
        { "data-slot": "avatar-fallback", ...props },
        children as React.ReactNode
      ),
  };
});

import TeamPage from "@/app/dashboard/team/page";

// ─── Tests ───────────────────────────────────────────────

describe("TeamPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseUserTeamReturn = {
      team: {
        id: "team-1",
        name: "Personal",
        rate_limit_month: 50,
        rate_limit_minute: 200,
      },
      loading: false,
      error: null,
      refetch: vi.fn(),
    };
    mockUseTeamMembersReturn = {
      members: [
        { user_id: "u-1", email: "test@example.com", role: "member" },
        { user_id: "u-2", email: "admin@example.com", role: "admin" },
      ],
      loading: false,
      error: null,
      refetch: vi.fn(),
    };
  });

  it("renders the page title 'Team'", () => {
    render(<TeamPage />);
    expect(screen.getByText("Team")).toBeInTheDocument();
  });

  it("renders workspace name from team", () => {
    render(<TeamPage />);
    expect(screen.getByText("Workspace: Personal")).toBeInTheDocument();
  });

  it("renders member emails", () => {
    render(<TeamPage />);
    expect(screen.getAllByText("test@example.com").length).toBeGreaterThan(0);
    expect(screen.getAllByText("admin@example.com").length).toBeGreaterThan(0);
  });

  it("renders Member/role badges for each member", () => {
    render(<TeamPage />);
    expect(screen.getByText("member")).toBeInTheDocument();
    expect(screen.getByText("admin")).toBeInTheDocument();
  });

  it("renders avatar initials for members", () => {
    render(<TeamPage />);
    // First chars of emails: T and A
    expect(screen.getByText("T")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("renders Members card header", () => {
    render(<TeamPage />);
    expect(screen.getByText("Members")).toBeInTheDocument();
  });

  it("shows empty state when no members", () => {
    mockUseTeamMembersReturn = {
      ...mockUseTeamMembersReturn,
      members: [],
    };
    render(<TeamPage />);
    expect(screen.getByText("No team members")).toBeInTheDocument();
  });

  it("shows loading skeletons when data is loading", () => {
    mockUseUserTeamReturn = {
      ...mockUseUserTeamReturn,
      loading: true,
    };
    const { container } = render(<TeamPage />);
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });
});
