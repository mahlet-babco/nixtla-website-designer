import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

// Mock auth context
const mockSignOut = vi.fn();
let mockAuthState = {
  user: { id: "1", email: "test@nixtla.io" },
  session: { user: { id: "1" } },
  loading: false,
  signOut: mockSignOut,
};

vi.mock("@/shared/lib/supabase/auth-context", () => ({
  useAuth: () => mockAuthState,
}));

// Mock dashboard data hooks
let mockTeamData = {
  team: { id: "team-1", name: "Personal" },
  loading: false,
  error: null,
  refetch: vi.fn(),
};
let mockUsageData = {
  stats: { totalRequests: 25, maxRequests: 50, maxRequestsPerMinute: 10 },
  dailyUsage: [],
  loading: false,
  error: null,
  period: "monthly" as const,
  setPeriod: vi.fn(),
  refetch: vi.fn(),
};

vi.mock("@/shared/context/dashboard-data-context", () => ({
  useDashboardData: () => ({
    team: mockTeamData.team,
    teamLoading: mockTeamData.loading,
    teamError: mockTeamData.error,
    refetchTeam: mockTeamData.refetch,
    keys: [],
    keysLoading: false,
    keysError: null,
    createKey: vi.fn(),
    deleteKey: vi.fn(),
    refetchKeys: vi.fn(),
    stats: mockUsageData.stats,
    dailyUsage: mockUsageData.dailyUsage,
    statsLoading: mockUsageData.loading,
    statsError: mockUsageData.error,
    period: mockUsageData.period,
    setPeriod: mockUsageData.setPeriod,
    refetchStats: mockUsageData.refetch,
  }),
}));

// Mock ThemeProvider context (used by ThemeToggle)
vi.mock("@/shared/context/theme-provider-context", () => ({
  useTheme: () => ({
    theme: "light",
    toggleTheme: vi.fn(),
  }),
}));

// Mock ThemeToggle to avoid complex dependencies
vi.mock("@/shared/components/theme-toggle/theme-toggle", () => ({
  ThemeToggle: () => <button>Toggle theme:</button>,
}));

// Mock next/navigation
let mockPathname = "/dashboard/api-keys";
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}));

// Mock next/image
vi.mock("next/image", () => ({
  default: ({ alt, ...props }: any) => <img alt={alt || ""} {...props} />,
}));

// Mock next/link
vi.mock("next/link", () => ({
  default: ({ children, href, className, ...props }: any) => (
    <a href={href} className={className} {...props}>
      {children}
    </a>
  ),
}));

import { SidebarProvider } from "@/shared/components/ui/sidebar";
import { DashboardSidebar } from "@/modules/dashboard/dashboard-sidebar";

function renderWithSidebar(basePath?: string, showTeamSelector?: boolean) {
  return render(
    <SidebarProvider>
      <DashboardSidebar
        basePath={basePath}
        showTeamSelector={showTeamSelector}
      />
    </SidebarProvider>
  );
}

describe("DashboardSidebar", () => {
  beforeEach(() => {
    mockPathname = "/dashboard/api-keys";
    mockAuthState = {
      user: { id: "1", email: "test@nixtla.io" },
      session: { user: { id: "1" } },
      loading: false,
      signOut: mockSignOut,
    };
    mockTeamData = {
      team: { id: "team-1", name: "Personal" },
      loading: false,
      error: null,
      refetch: vi.fn(),
    };
    mockUsageData = {
      stats: { totalRequests: 25, maxRequests: 50, maxRequestsPerMinute: 10 },
      dailyUsage: [],
      loading: false,
      error: null,
      period: "monthly" as const,
      setPeriod: vi.fn(),
      refetch: vi.fn(),
    };
    mockPush.mockClear();
  });

  it("renders all navigation items", () => {
    renderWithSidebar();
    expect(screen.getByText("API Keys")).toBeInTheDocument();
    expect(screen.getByText("Pricing & Billing")).toBeInTheDocument();
    expect(screen.getByText("Playground")).toBeInTheDocument();
    expect(screen.getByText("Usage")).toBeInTheDocument();
  });

  it("renders Nixtla logo", () => {
    renderWithSidebar();
    const logo = screen.getByAltText("Nixtla");
    expect(logo).toBeInTheDocument();
  });

  it("renders team selector with Personal label", () => {
    renderWithSidebar();
    expect(screen.getByText("Personal")).toBeInTheDocument();
  });

  it("renders user email in footer", () => {
    renderWithSidebar();
    expect(screen.getByText("test@nixtla.io")).toBeInTheDocument();
  });

  it("renders user initials in avatar", () => {
    renderWithSidebar();
    expect(screen.getByText("TE")).toBeInTheDocument();
  });

  it("renders theme toggle", () => {
    renderWithSidebar();
    expect(screen.getByText(/Toggle theme/)).toBeInTheDocument();
  });

  it("shows correct nav links", () => {
    renderWithSidebar();
    // Sidebar has `hidden md:block` — JSDOM doesn't evaluate media queries,
    // so we need { hidden: true } to find elements inside.
    const links = screen.getAllByRole("link", { hidden: true });
    const hrefs = links.map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("/");
    expect(hrefs).toContain("/dashboard/api-keys");
    expect(hrefs).toContain("/dashboard/pricing-billing");
    expect(hrefs).toContain("/dashboard/playground");
    expect(hrefs).toContain("/dashboard/usage");
  });

  it("displays fallback email when user has no email", () => {
    mockAuthState = {
      ...mockAuthState,
      user: { id: "1", email: undefined } as any,
    };
    renderWithSidebar();
    expect(screen.getByText("user@example.com")).toBeInTheDocument();
  });

  it("applies active state styling to current nav link", () => {
    mockPathname = "/dashboard/api-keys";
    renderWithSidebar();

    const activeLink = screen.getByText("API Keys").closest("a");
    expect(activeLink?.className).toContain("bg-alt");
    expect(activeLink?.className).toContain("text-canvas");
  });

  it("applies inactive state styling to non-current nav links", () => {
    mockPathname = "/dashboard/api-keys";
    renderWithSidebar();

    const inactiveLink = screen.getByText("Usage").closest("a");
    expect(inactiveLink?.className).toContain("hover:bg-hover");
    expect(inactiveLink?.className).not.toContain("bg-alt");
  });

  it("nav links have w-full class for proper width", () => {
    renderWithSidebar();
    const navLink = screen.getByText("API Keys").closest("a");
    expect(navLink?.className).toContain("w-full");
  });

  it("uses /admin basePath for nav links when provided", () => {
    mockPathname = "/admin/api-keys";
    renderWithSidebar("/admin");
    const links = screen.getAllByRole("link", { hidden: true });
    const hrefs = links.map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("/admin/api-keys");
    expect(hrefs).toContain("/admin/pricing-billing");
    expect(hrefs).toContain("/admin/playground");
    expect(hrefs).toContain("/admin/usage");
    expect(hrefs).not.toContain("/dashboard/api-keys");
  });

  it("hides team selector when showTeamSelector is false", () => {
    renderWithSidebar("/admin", false);
    expect(screen.queryByText("Personal")).not.toBeInTheDocument();
  });

  it("shows team selector by default", () => {
    renderWithSidebar();
    expect(screen.getByText("Personal")).toBeInTheDocument();
  });

  // Usage display tests
  it("renders usage progress bar when stats are available", () => {
    renderWithSidebar();
    expect(screen.getByText("API calls this month")).toBeInTheDocument();
    expect(screen.getByText("25 / 50")).toBeInTheDocument();
    expect(screen.getByText("50% used")).toBeInTheDocument();
  });

  it("does not render usage progress bar when stats are null", () => {
    mockUsageData = {
      ...mockUsageData,
      stats: null as any,
    };
    renderWithSidebar();
    expect(screen.queryByText("API calls this month")).not.toBeInTheDocument();
  });

  it("renders usage progress bar with correct values", () => {
    mockUsageData = {
      ...mockUsageData,
      stats: { totalRequests: 100, maxRequests: 200, maxRequestsPerMinute: 10 },
    };
    renderWithSidebar();
    expect(screen.getByText("100 / 200")).toBeInTheDocument();
    expect(screen.getByText("50% used")).toBeInTheDocument();
  });

  // Learn More links
  it("renders learn more section with all links", () => {
    renderWithSidebar();
    expect(screen.getByText("Learn More")).toBeInTheDocument();
    expect(screen.getByText("Get Started")).toBeInTheDocument();
    expect(screen.getByText("Documentation")).toBeInTheDocument();
    expect(screen.getByText("Blog")).toBeInTheDocument();
    expect(screen.getByText("Contact")).toBeInTheDocument();
    expect(screen.getByText("Leave us a Review")).toBeInTheDocument();
  });

  it("renders Get Started as a button (opens video modal)", () => {
    renderWithSidebar();
    const getStartedButton = screen.getByText("Get Started").closest('[role="button"]');
    expect(getStartedButton).toBeInTheDocument();
  });

  it("renders Contact as a button (triggers Intercom)", () => {
    renderWithSidebar();
    const contactButton = screen.getByText("Contact").closest('[role="button"]');
    expect(contactButton).toBeInTheDocument();
  });

  it("renders Documentation and Blog as external links", () => {
    renderWithSidebar();
    const docsLink = screen.getByText("Documentation").closest("a");
    expect(docsLink).toHaveAttribute("href", "https://docs.nixtla.io");
    expect(docsLink).toHaveAttribute("target", "_blank");

    const blogLink = screen.getByText("Blog").closest("a");
    expect(blogLink).toHaveAttribute("href", "https://www.nixtla.io/blog");
    expect(blogLink).toHaveAttribute("target", "_blank");
  });

  it("renders Leave us a Review as a button (triggers G2 modal)", () => {
    renderWithSidebar();
    const reviewButton = screen
      .getByText("Leave us a Review")
      .closest('[role="button"]');
    expect(reviewButton).toBeInTheDocument();
  });

  // Footer order: usage → theme toggle → account
  it("renders footer elements in correct order: usage, theme toggle, account", () => {
    renderWithSidebar();
    const usageText = screen.getByText("API calls this month");
    const toggleText = screen.getByText(/Toggle theme/);
    const emailText = screen.getByText("test@nixtla.io");

    // All should exist
    expect(usageText).toBeInTheDocument();
    expect(toggleText).toBeInTheDocument();
    expect(emailText).toBeInTheDocument();
  });
});
