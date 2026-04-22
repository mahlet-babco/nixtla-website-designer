import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// ─── Mock data ───────────────────────────────────────────

const mockUpdateProfile = vi.fn();
const mockSignOut = vi.fn();

let mockUseUserProfileReturn: {
  profile: { id: string; email: string; name: string } | null;
  loading: boolean;
  error: string | null;
  updateProfile: ReturnType<typeof vi.fn>;
  refetch: ReturnType<typeof vi.fn>;
} = {
  profile: { id: "u-1", email: "test@example.com", name: "Test User" },
  loading: false,
  error: null,
  updateProfile: mockUpdateProfile,
  refetch: vi.fn(),
};

// ─── Mocks ───────────────────────────────────────────────

vi.mock("@/shared/hooks/use-dashboard-data", () => ({
  useUserProfile: () => mockUseUserProfileReturn,
}));

vi.mock("@/shared/lib/supabase/auth-context", () => ({
  useAuth: () => ({
    user: { email: "test@example.com" },
    session: {},
    loading: false,
    signOut: mockSignOut,
  }),
}));

vi.mock("@/shared/lib/supabase/client", () => ({
  supabase: {
    from: () => ({
      update: () => ({
        eq: () => Promise.resolve({ data: null, error: null }),
      }),
    }),
  },
}));

// Mock Radix dependencies
vi.mock("radix-ui", () => {
  const React = require("react");
  return {
    AlertDialog: {
      Root: ({ children }: { children: React.ReactNode }) =>
        React.createElement("div", null, children),
      Trigger: ({ children, ...props }: Record<string, unknown>) =>
        React.createElement("button", props, children as React.ReactNode),
      Portal: ({ children }: { children: React.ReactNode }) =>
        React.createElement("div", null, children),
      Overlay: () => null,
      Content: ({ children }: { children: React.ReactNode }) =>
        React.createElement("div", null, children),
      Title: ({ children }: { children: React.ReactNode }) =>
        React.createElement("h2", null, children),
      Description: ({ children }: { children: React.ReactNode }) =>
        React.createElement("p", null, children),
      Action: ({ children, ...props }: Record<string, unknown>) =>
        React.createElement("button", props, children as React.ReactNode),
      Cancel: ({ children }: { children: React.ReactNode }) =>
        React.createElement("button", null, children),
    },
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

import AccountPage from "@/app/dashboard/account/page";

// ─── Tests ───────────────────────────────────────────────

describe("AccountPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseUserProfileReturn = {
      profile: { id: "u-1", email: "test@example.com", name: "Test User" },
      loading: false,
      error: null,
      updateProfile: mockUpdateProfile,
      refetch: vi.fn(),
    };
  });

  it("renders the page title 'Account Settings'", () => {
    render(<AccountPage />);
    expect(screen.getByText("Account Settings")).toBeInTheDocument();
  });

  it("renders the Full Name label and input", () => {
    render(<AccountPage />);
    expect(screen.getByText("Full Name")).toBeInTheDocument();
    const nameInput = screen.getByPlaceholderText("Your name");
    expect(nameInput).toBeInTheDocument();
  });

  it("renders the Email label and input (disabled)", () => {
    render(<AccountPage />);
    expect(screen.getByText("Email")).toBeInTheDocument();
    const emailInput = screen.getByDisplayValue("test@example.com");
    expect(emailInput).toBeDisabled();
  });

  it("renders the Company label and input", () => {
    render(<AccountPage />);
    expect(screen.getByText("Company")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Your company")).toBeInTheDocument();
  });

  it("renders the Job Position label and input", () => {
    render(<AccountPage />);
    expect(screen.getByText("Job Position")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Your job position")
    ).toBeInTheDocument();
  });

  it("renders the Intended Use label and input", () => {
    render(<AccountPage />);
    expect(screen.getByText("Intended Use")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("How do you plan to use Nixtla?")
    ).toBeInTheDocument();
  });

  it("renders the Save Changes button", () => {
    render(<AccountPage />);
    expect(
      screen.getByRole("button", { name: /save changes/i })
    ).toBeInTheDocument();
  });

  it("renders the Danger Zone section", () => {
    render(<AccountPage />);
    expect(screen.getByText("Danger Zone")).toBeInTheDocument();
  });

  it("renders the Delete Account button", () => {
    render(<AccountPage />);
    const deleteButtons = screen.getAllByRole("button", {
      name: /delete account/i,
    });
    expect(deleteButtons.length).toBeGreaterThan(0);
  });

  it("shows loading skeletons when profile is loading", () => {
    mockUseUserProfileReturn = {
      ...mockUseUserProfileReturn,
      profile: null,
      loading: true,
    };
    const { container } = render(<AccountPage />);
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });
});
