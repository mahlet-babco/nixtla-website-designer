import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// ─── Mock data ───────────────────────────────────────────

const mockSetPeriod = vi.fn();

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

let mockUseUsageStatsReturn = {
  stats: { totalRequests: 12, maxRequests: 50, maxRequestsPerMinute: 200 },
  dailyUsage: [{ date: "2026-02-01", count: 5 }],
  loading: false,
  error: null,
  period: "daily" as const,
  setPeriod: mockSetPeriod,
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
    stats: mockUseUsageStatsReturn.stats,
    dailyUsage: mockUseUsageStatsReturn.dailyUsage,
    statsLoading: mockUseUsageStatsReturn.loading,
    statsError: mockUseUsageStatsReturn.error,
    period: mockUseUsageStatsReturn.period,
    setPeriod: mockUseUsageStatsReturn.setPeriod,
    refetchStats: mockUseUsageStatsReturn.refetch,
  }),
}));

vi.mock("@/shared/lib/supabase/auth-context", () => ({
  useAuth: () => ({
    user: { email: "test@example.com" },
    session: {},
    loading: false,
    signOut: vi.fn(),
  }),
}));

// Mock Radix Progress
vi.mock("radix-ui", () => {
  const React = require("react");
  return {
    Progress: {
      Root: ({
        children,
        className,
      }: {
        children: React.ReactNode;
        className?: string;
      }) =>
        React.createElement(
          "div",
          { className, role: "progressbar" },
          children
        ),
      Indicator: ({ style }: { style: React.CSSProperties }) =>
        React.createElement("div", { style }),
    },
    Label: {
      Root: ({
        children,
        ...props
      }: {
        children: React.ReactNode;
        className?: string;
      }) => React.createElement("label", props, children),
    },
  };
});

// Mock Radix Tabs
vi.mock("@radix-ui/react-tabs", () => {
  const React = require("react");
  return {
    Root: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(
        "div",
        { "data-slot": "tabs", ...props },
        children as React.ReactNode
      ),
    List: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(
        "div",
        { "data-slot": "tabs-list", role: "tablist", ...props },
        children as React.ReactNode
      ),
    Trigger: ({ children, value, ...props }: Record<string, unknown>) =>
      React.createElement(
        "button",
        { role: "tab", "data-value": value, ...props },
        children as React.ReactNode
      ),
    Content: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement("div", props, children as React.ReactNode),
  };
});

// Mock recharts to avoid rendering issues in jsdom
vi.mock("recharts", () => {
  const React = require("react");
  return {
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) =>
      React.createElement("div", null, children),
    BarChart: ({ children }: { children: React.ReactNode }) =>
      React.createElement("div", { "data-testid": "bar-chart" }, children),
    Bar: () => null,
    XAxis: () => null,
    YAxis: () => null,
    CartesianGrid: () => null,
    Tooltip: () => null,
    Legend: () => null,
  };
});

import UsagePage from "@/app/dashboard/usage/page";

// ─── Tests ───────────────────────────────────────────────

describe("UsagePage", () => {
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
    mockUseUsageStatsReturn = {
      stats: { totalRequests: 12, maxRequests: 50, maxRequestsPerMinute: 200 },
      dailyUsage: [{ date: "2026-02-01", count: 5 }],
      loading: false,
      error: null,
      period: "daily" as const,
      setPeriod: mockSetPeriod,
      refetch: vi.fn(),
    };
  });

  it("renders the page title 'Usage'", () => {
    render(<UsagePage />);
    expect(screen.getByText("Usage")).toBeInTheDocument();
  });

  it("renders description text", () => {
    render(<UsagePage />);
    expect(
      screen.getByText("Monitor your API usage and rate limits.")
    ).toBeInTheDocument();
  });

  it("renders the Monthly Usage summary card", () => {
    render(<UsagePage />);
    expect(screen.getByText("Monthly Usage")).toBeInTheDocument();
  });

  it("renders the Rate Limit summary card", () => {
    render(<UsagePage />);
    expect(screen.getByText("Rate Limit")).toBeInTheDocument();
  });

  it("renders rate limit value and label", () => {
    render(<UsagePage />);
    expect(screen.getByText("200")).toBeInTheDocument();
    expect(screen.getByText("requests per minute")).toBeInTheDocument();
  });

  it("renders usage progress bar with correct values", () => {
    render(<UsagePage />);
    expect(screen.getByText("12 / 50")).toBeInTheDocument();
    expect(screen.getByText("24% used")).toBeInTheDocument();
  });

  it("renders period tabs (Daily, Weekly, Monthly, Yearly)", () => {
    render(<UsagePage />);
    expect(screen.getByRole("tab", { name: "Daily" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Weekly" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Monthly" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Yearly" })).toBeInTheDocument();
  });

  it("shows loading skeletons when data is loading", () => {
    mockUseUserTeamReturn = {
      ...mockUseUserTeamReturn,
      loading: true,
    };
    const { container } = render(<UsagePage />);
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("shows empty chart message when no usage data", () => {
    mockUseUsageStatsReturn = {
      ...mockUseUsageStatsReturn,
      dailyUsage: [],
    };
    render(<UsagePage />);
    expect(screen.getByText("No usage data yet")).toBeInTheDocument();
  });
});
