import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// ─── Mock data ───────────────────────────────────────────

const mockTeam = { id: "team-1", name: "Nixtla Team", rate_limit_month: 100000, rate_limit_minute: 2000 };

const mockKeys = [
  {
    id: "key-1",
    value: "nixak-abc123def456ghi789jkl012mno345pqr678stu901vwx234yz",
    status: "active",
    created_at: "2026-01-15T10:00:00Z",
    name: "Production",
    rate_limit_month: 50000,
    rate_limit_minute: 1000,
  },
  {
    id: "key-2",
    value: "nixak-zzz999yyy888xxx777www666vvv555uuu444ttt333sss222rr",
    status: "active",
    created_at: "2026-02-10T10:00:00Z",
    name: "Development",
    rate_limit_month: 100000,
    rate_limit_minute: 2000,
  },
];

const mockStats = {
  totalRequests: 1250,
  maxRequests: 10000,
  maxRequestsPerMinute: 60,
};

const mockCreateKey = vi.fn();
const mockDeleteKey = vi.fn();
const mockUpdateKey = vi.fn();

// ─── Mocks ───────────────────────────────────────────────

let mockUseUserTeamReturn = {
  team: mockTeam,
  loading: false,
  error: null,
  refetch: vi.fn(),
};

let mockUseApiKeysReturn = {
  keys: mockKeys,
  loading: false,
  error: null,
  createKey: mockCreateKey,
  deleteKey: mockDeleteKey,
  updateKey: mockUpdateKey,
  refetch: vi.fn(),
};

let mockUseUsageStatsReturn = {
  stats: mockStats,
  dailyUsage: [],
  loading: false,
  error: null,
  period: "monthly" as const,
  setPeriod: vi.fn(),
  refetch: vi.fn(),
};

vi.mock("@/shared/context/dashboard-data-context", () => ({
  useDashboardData: () => ({
    team: mockUseUserTeamReturn.team,
    teamLoading: mockUseUserTeamReturn.loading,
    teamError: mockUseUserTeamReturn.error,
    refetchTeam: mockUseUserTeamReturn.refetch,
    keys: mockUseApiKeysReturn.keys,
    keysLoading: mockUseApiKeysReturn.loading,
    keysError: mockUseApiKeysReturn.error,
    createKey: mockUseApiKeysReturn.createKey,
    deleteKey: mockUseApiKeysReturn.deleteKey,
    updateKey: mockUseApiKeysReturn.updateKey,
    refetchKeys: mockUseApiKeysReturn.refetch,
    stats: mockUseUsageStatsReturn.stats,
    dailyUsage: mockUseUsageStatsReturn.dailyUsage,
    statsLoading: mockUseUsageStatsReturn.loading,
    statsError: mockUseUsageStatsReturn.error,
    period: mockUseUsageStatsReturn.period,
    setPeriod: mockUseUsageStatsReturn.setPeriod,
    refetchStats: mockUseUsageStatsReturn.refetch,
  }),
}));

// Mock Radix portals to render inline (for Progress)
vi.mock("@radix-ui/react-dialog", async () => {
  const React = await import("react");
  return {
    Root: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement("div", { "data-testid": "dialog-root", ...props }, children as React.ReactNode),
    Trigger: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement("button", props, children as React.ReactNode),
    Portal: ({ children }: Record<string, unknown>) =>
      React.createElement("div", null, children as React.ReactNode),
    Overlay: ({ children }: Record<string, unknown>) =>
      React.createElement("div", null, children as React.ReactNode),
    Content: ({ children }: Record<string, unknown>) =>
      React.createElement("div", null, children as React.ReactNode),
    Title: ({ children }: Record<string, unknown>) =>
      React.createElement("h2", null, children as React.ReactNode),
    Description: ({ children }: Record<string, unknown>) =>
      React.createElement("p", null, children as React.ReactNode),
    Close: ({ children }: Record<string, unknown>) =>
      React.createElement("button", null, children as React.ReactNode),
  };
});

vi.mock("radix-ui", () => {
  const React = require("react");
  return {
    AlertDialog: {
      Root: ({ children, open }: { children: React.ReactNode; open: boolean }) =>
        open ? React.createElement("div", null, children) : null,
      Trigger: ({ children }: { children: React.ReactNode }) =>
        React.createElement("button", null, children),
      Portal: ({ children }: { children: React.ReactNode }) =>
        React.createElement("div", null, children),
      Overlay: () => null,
      Content: ({ children }: { children: React.ReactNode }) =>
        React.createElement("div", null, children),
      Title: ({ children }: { children: React.ReactNode }) =>
        React.createElement("h2", null, children),
      Description: ({ children }: { children: React.ReactNode }) =>
        React.createElement("p", null, children),
      Action: ({ children }: { children: React.ReactNode }) =>
        React.createElement("button", null, children),
      Cancel: ({ children }: { children: React.ReactNode }) =>
        React.createElement("button", null, children),
    },
    Progress: {
      Root: ({ children, className }: { children: React.ReactNode; className?: string }) =>
        React.createElement("div", { className, role: "progressbar" }, children),
      Indicator: ({ style }: { style: React.CSSProperties }) =>
        React.createElement("div", { style }),
    },
    Slot: {
      Root: ({ children }: { children: React.ReactNode }) =>
        React.createElement("span", null, children),
    },
  };
});

import ApiKeysPage from "@/app/dashboard/api-keys/page";

// ─── Tests ───────────────────────────────────────────────

describe("ApiKeysPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseUserTeamReturn = {
      team: mockTeam,
      loading: false,
      error: null,
      refetch: vi.fn(),
    };
    mockUseApiKeysReturn = {
      keys: mockKeys,
      loading: false,
      error: null,
      createKey: mockCreateKey,
      deleteKey: mockDeleteKey,
      updateKey: mockUpdateKey,
      refetch: vi.fn(),
    };
    mockUseUsageStatsReturn = {
      stats: mockStats,
      dailyUsage: [],
      loading: false,
      error: null,
      period: "monthly" as const,
      setPeriod: vi.fn(),
      refetch: vi.fn(),
    };
  });

  it("renders the page title 'API Keys'", () => {
    render(<ApiKeysPage />);
    expect(screen.getByText("API Keys")).toBeInTheDocument();
  });

  it("renders truncated key values", () => {
    render(<ApiKeysPage />);
    // Key values are truncated: first 10 chars + "..." + last 6 chars
    expect(screen.getByText("nixak-abc1...x234yz")).toBeInTheDocument();
    expect(screen.getByText("nixak-zzz9...s222rr")).toBeInTheDocument();
  });

  it("shows the Create Key button", () => {
    render(<ApiKeysPage />);
    expect(
      screen.getByRole("button", { name: /create key/i })
    ).toBeInTheDocument();
  });

  it("shows Active badges for each key", () => {
    render(<ApiKeysPage />);
    const badges = screen.getAllByText("Active");
    expect(badges).toHaveLength(2);
  });

  it("shows delete button for each key", () => {
    render(<ApiKeysPage />);
    const deleteButtons = screen.getAllByRole("button", { name: /delete key/i });
    expect(deleteButtons).toHaveLength(2);
  });

  it("shows truncation warning when keys exist", () => {
    render(<ApiKeysPage />);
    expect(
      screen.getByText(/shown in truncated form for security/i)
    ).toBeInTheDocument();
  });

  it("shows empty state when there are no keys", () => {
    mockUseApiKeysReturn = {
      ...mockUseApiKeysReturn,
      keys: [],
    };
    render(<ApiKeysPage />);
    expect(screen.getByText("No API keys yet")).toBeInTheDocument();
    expect(
      screen.getByText("Create your first API key to get started with Nixtla.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /create your first api key/i })
    ).toBeInTheDocument();
  });

  it("shows loading skeletons when data is loading", () => {
    mockUseUserTeamReturn = {
      ...mockUseUserTeamReturn,
      loading: true,
    };
    const { container } = render(<ApiKeysPage />);
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows description text", () => {
    render(<ApiKeysPage />);
    expect(
      screen.getByText("Manage your API keys for accessing Nixtla services.")
    ).toBeInTheDocument();
  });

  it("shows rate limits for each key", () => {
    render(<ApiKeysPage />);
    // Key 1: 50K/mo, 1K/min
    expect(screen.getByText(/50K\/mo/)).toBeInTheDocument();
    expect(screen.getByText(/1K\/min/)).toBeInTheDocument();
    // Key 2: 100K/mo, 2K/min
    expect(screen.getByText(/100K\/mo/)).toBeInTheDocument();
    expect(screen.getByText(/2K\/min/)).toBeInTheDocument();
  });

  it("shows edit button for each key", () => {
    render(<ApiKeysPage />);
    const editButtons = screen.getAllByRole("button", { name: /edit key/i });
    expect(editButtons).toHaveLength(2);
  });

  it("renders both edit and delete buttons for each key", () => {
    render(<ApiKeysPage />);
    const editButtons = screen.getAllByRole("button", { name: /edit key/i });
    const deleteButtons = screen.getAllByRole("button", { name: /delete key/i });
    expect(editButtons).toHaveLength(2);
    expect(deleteButtons).toHaveLength(2);
  });

  it("shows key names when present", () => {
    render(<ApiKeysPage />);
    expect(screen.getByText("Production")).toBeInTheDocument();
    expect(screen.getByText("Development")).toBeInTheDocument();
  });

  it("formats large rate limits with M suffix", () => {
    mockUseApiKeysReturn = {
      ...mockUseApiKeysReturn,
      keys: [{
        id: "key-3",
        value: "nixak-abc123def456ghi789jkl012mno345pqr678stu901vwx234yz",
        status: "active",
        created_at: "2026-01-15T10:00:00Z",
        name: "High Volume",
        rate_limit_month: 5000000,
        rate_limit_minute: 500,
      }],
    };
    render(<ApiKeysPage />);
    expect(screen.getByText(/5\.0M\/mo/)).toBeInTheDocument();
  });
});
