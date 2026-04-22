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

let mockUseApiKeysReturn = {
  keys: [
    {
      id: "key-1",
      value:
        "nixak-abc123def456abc123def456abc123def456abc123def456abc123def456abc123def456abc12345",
      status: "active",
      created_at: "2026-01-15T10:00:00Z",
    },
  ],
  loading: false,
  error: null,
  createKey: vi.fn(),
  deleteKey: vi.fn(),
  refetch: vi.fn(),
};

// ─── Mocks ───────────────────────────────────────────────

vi.mock("@/shared/context/dashboard-data-context", () => ({
  useDashboardData: () => ({
    ...mockUseUserTeamReturn,
    teamLoading: mockUseUserTeamReturn.loading,
    teamError: mockUseUserTeamReturn.error,
    refetchTeam: mockUseUserTeamReturn.refetch,
    ...mockUseApiKeysReturn,
    keysLoading: mockUseApiKeysReturn.loading,
    keysError: mockUseApiKeysReturn.error,
    refetchKeys: mockUseApiKeysReturn.refetch,
    stats: null,
    dailyUsage: [],
    statsLoading: false,
    statsError: null,
    period: "monthly" as const,
    setPeriod: vi.fn(),
    refetchStats: vi.fn(),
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

// Mock Radix Select
vi.mock("@radix-ui/react-select", () => {
  const React = require("react");
  return {
    Root: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(
        "div",
        { "data-slot": "select", ...props },
        children as React.ReactNode
      ),
    Trigger: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(
        "button",
        { "data-slot": "select-trigger", ...props },
        children as React.ReactNode
      ),
    Value: ({ placeholder, ...props }: Record<string, unknown>) =>
      React.createElement(
        "span",
        { "data-slot": "select-value", ...props },
        placeholder as string
      ),
    Portal: ({ children }: { children: React.ReactNode }) =>
      React.createElement("div", null, children),
    Content: ({ children }: { children: React.ReactNode }) =>
      React.createElement("div", null, children),
    Viewport: ({ children }: { children: React.ReactNode }) =>
      React.createElement("div", null, children),
    Item: ({ children, value }: { children: React.ReactNode; value: string }) =>
      React.createElement(
        "div",
        { role: "option", "data-value": value },
        children
      ),
    ItemText: ({ children }: { children: React.ReactNode }) =>
      React.createElement("span", null, children),
    ItemIndicator: ({ children }: { children: React.ReactNode }) =>
      React.createElement("span", null, children),
    Icon: ({ children }: { children: React.ReactNode }) =>
      React.createElement("span", null, children),
    ScrollUpButton: () => null,
    ScrollDownButton: () => null,
  };
});

// Mock Radix Label
vi.mock("radix-ui", () => {
  const React = require("react");
  return {
    Label: {
      Root: ({ children, ...props }: Record<string, unknown>) =>
        React.createElement("label", props, children as React.ReactNode),
    },
    Slot: {
      Root: ({ children }: { children: React.ReactNode }) =>
        React.createElement("span", null, children),
    },
  };
});

// Mock Radix Collapsible
vi.mock("@radix-ui/react-collapsible", () => {
  const React = require("react");
  return {
    Root: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(
        "div",
        { "data-slot": "collapsible", ...props },
        children as React.ReactNode
      ),
    CollapsibleTrigger: ({
      children,
      asChild,
      ...props
    }: Record<string, unknown>) =>
      asChild
        ? (children as React.ReactElement)
        : React.createElement("button", props, children as React.ReactNode),
    CollapsibleContent: ({ children, ...props }: Record<string, unknown>) =>
      React.createElement(
        "div",
        { "data-slot": "collapsible-content", ...props },
        children as React.ReactNode
      ),
  };
});

// Mock BlogPostCharts component used by PlaygroundPage
vi.mock("@/shared/components/blog/blogCharts/blog-post-charts", () => {
  const React = require("react");
  return {
    __esModule: true,
    default: ({ chartConfig }: { chartConfig: Record<string, unknown> }) =>
      React.createElement(
        "div",
        { "data-testid": "blog-post-charts" },
        `Chart: ${(chartConfig?.data as unknown[])?.length ?? 0} points`
      ),
  };
});

import PlaygroundPage from "@/app/dashboard/playground/page";

// ─── Tests ───────────────────────────────────────────────

describe("PlaygroundPage", () => {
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
    mockUseApiKeysReturn = {
      keys: [
        {
          id: "key-1",
          value:
            "nixak-abc123def456abc123def456abc123def456abc123def456abc123def456abc123def456abc12345",
          status: "active",
          created_at: "2026-01-15T10:00:00Z",
        },
      ],
      loading: false,
      error: null,
      createKey: vi.fn(),
      deleteKey: vi.fn(),
      refetch: vi.fn(),
    };
  });

  it("renders the page title 'Playground'", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Playground")).toBeInTheDocument();
  });

  it("renders the description text", () => {
    render(<PlaygroundPage />);
    expect(
      screen.getByText("Test time series forecasting with your data.")
    ).toBeInTheDocument();
  });

  it("renders the Configuration card", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Configuration")).toBeInTheDocument();
  });

  it("renders the Model selector with labels", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Model")).toBeInTheDocument();
    // Model options are in the select content
    expect(
      screen.getByRole("option", { name: /timegpt-1-long-horizon/i })
    ).toBeInTheDocument();
  });

  it("renders the Forecast Horizon input", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Forecast Horizon")).toBeInTheDocument();
    const horizonInput = screen.getByDisplayValue("12");
    expect(horizonInput).toBeInTheDocument();
  });

  it("renders file upload buttons", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Historical Data")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /upload csv$/i })
    ).toBeInTheDocument();
  });

  it("renders the Generate Forecast button", () => {
    render(<PlaygroundPage />);
    expect(
      screen.getByRole("button", { name: /generate forecast/i })
    ).toBeInTheDocument();
  });

  it("renders the Results card", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Results")).toBeInTheDocument();
  });

  it("shows empty state message when no data", () => {
    render(<PlaygroundPage />);
    expect(
      screen.getByText("Upload data and generate a forecast")
    ).toBeInTheDocument();
  });

  it("renders the API Key selector label", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("API Key")).toBeInTheDocument();
  });

  it("renders the Loss Function selector", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Loss Function")).toBeInTheDocument();
  });

  it("renders the Data Frequency selector", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Data Frequency")).toBeInTheDocument();
  });

  it("renders the Confidence Level input", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Confidence Level (%)")).toBeInTheDocument();
    const confidenceInput = screen.getByDisplayValue("90");
    expect(confidenceInput).toBeInTheDocument();
  });

  it("renders the Advanced Options section", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Advanced Options")).toBeInTheDocument();
  });

  it("renders column configuration fields in advanced options", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("ID Column")).toBeInTheDocument();
    expect(screen.getByText("Time Column")).toBeInTheDocument();
    expect(screen.getByText("Target Column")).toBeInTheDocument();
  });

  it("renders fine-tuning fields in advanced options", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Fine-tune Steps")).toBeInTheDocument();
    expect(screen.getByText("Fine-tune Depth")).toBeInTheDocument();
  });

  it("renders example datasets card", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Example Datasets")).toBeInTheDocument();
  });

  it("renders example CSV download links", () => {
    render(<PlaygroundPage />);
    expect(screen.getByText("Electricity (no exogenous)")).toBeInTheDocument();
    expect(
      screen.getByText("Electricity with exogenous variables")
    ).toBeInTheDocument();
    expect(screen.getByText("Future exogenous variables")).toBeInTheDocument();
  });

  it("renders example CSV download as buttons (not anchor elements)", () => {
    render(<PlaygroundPage />);
    // Downloads now use programmatic fetch+blob to avoid cross-origin <a download> tab-open issue
    expect(screen.getByRole("button", { name: /Electricity \(no exogenous\)/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Electricity with exogenous variables/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Future exogenous variables/i })).toBeInTheDocument();
  });
});
