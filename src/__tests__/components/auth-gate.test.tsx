import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

// Track mock state
let mockAuthState = {
  session: null as any,
  loading: false,
  user: null as any,
  signOut: vi.fn(),
};

vi.mock("@/shared/lib/supabase/auth-context", () => ({
  useAuth: () => mockAuthState,
}));

// Mock LoginForm to avoid Supabase dependency
vi.mock("@/modules/dashboard/login-form", () => ({
  LoginForm: () => <div data-testid="login-form">Login Form</div>,
}));

// Mock OnboardingModal
vi.mock("@/modules/dashboard/onboarding-modal", () => ({
  OnboardingModal: ({
    open,
    onComplete,
  }: {
    open: boolean;
    onComplete: (data: any) => void;
  }) =>
    open ? (
      <div data-testid="onboarding-modal">
        Onboarding Modal
        <button
          onClick={() =>
            onComplete({
              name: "Test",
              company: "",
              job_position: "",
              intended_use: "",
            })
          }
        >
          Complete
        </button>
      </div>
    ) : null,
}));

// Mock supabase client
const mockGetSession = vi.fn();
const mockSupabaseSelect = vi.fn();
const mockSupabaseUpdate = vi.fn();

vi.mock("@/shared/lib/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
    },
    from: (table: string) => {
      if (table === "users") {
        return {
          select: (cols: string) => ({
            eq: (_col: string, _val: string) => ({
              single: () => mockSupabaseSelect(),
            }),
          }),
          update: (data: any) => ({
            eq: (_col: string, _val: string) => mockSupabaseUpdate(data),
          }),
        };
      }
      return {};
    },
  },
}));

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

import { AuthGate } from "@/modules/dashboard/auth-gate";

describe("AuthGate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockResolvedValue({ ok: true, json: async () => ({}) });
    mockGetSession.mockResolvedValue({
      data: {
        session: { access_token: "test-token-123" },
      },
    });
    // Default: user has a name (profile complete)
    mockSupabaseSelect.mockResolvedValue({
      data: { name: "Existing User" },
      error: null,
    });
    mockSupabaseUpdate.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows login form when no session", () => {
    mockAuthState = {
      session: null,
      loading: false,
      user: null,
      signOut: vi.fn(),
    };
    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );
    expect(screen.getByTestId("login-form")).toBeInTheDocument();
  });

  it("does not render children in DOM when no session", () => {
    mockAuthState = {
      session: null,
      loading: false,
      user: null,
      signOut: vi.fn(),
    };
    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );
    expect(screen.queryByTestId("dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Dashboard Content")).not.toBeInTheDocument();
  });

  it("shows loading state when loading", () => {
    mockAuthState = {
      session: null,
      loading: true,
      user: null,
      signOut: vi.fn(),
    };
    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );
    const loadingIcon = screen.getByAltText("Loading");
    expect(loadingIcon).toBeInTheDocument();
    expect(loadingIcon.tagName).toBe("IMG");
    expect(loadingIcon).toHaveAttribute("src", "/img/logo/icon-black.svg");
  });

  it("shows children when session exists and profile is complete", async () => {
    mockAuthState = {
      session: {
        user: {
          id: "1",
          email: "test@test.com",
          user_metadata: { full_name: "Test User" },
        },
      } as any,
      loading: false,
      user: { id: "1", email: "test@test.com" } as any,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    await waitFor(() => {
      expect(screen.getByTestId("dashboard")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("login-form")).not.toBeInTheDocument();
    expect(screen.queryByTestId("onboarding-modal")).not.toBeInTheDocument();
  });

  it("shows onboarding modal when profile name is missing", async () => {
    mockSupabaseSelect.mockResolvedValue({
      data: { name: null },
      error: null,
    });

    mockAuthState = {
      session: {
        user: { id: "1", email: "test@test.com", user_metadata: {} },
      } as any,
      loading: false,
      user: { id: "1", email: "test@test.com" } as any,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    await waitFor(() => {
      expect(screen.getByTestId("onboarding-modal")).toBeInTheDocument();
    });
  });

  it("shows onboarding modal when profile name is empty string", async () => {
    mockSupabaseSelect.mockResolvedValue({
      data: { name: "   " },
      error: null,
    });

    mockAuthState = {
      session: {
        user: { id: "1", email: "test@test.com", user_metadata: {} },
      } as any,
      loading: false,
      user: { id: "1", email: "test@test.com" } as any,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    await waitFor(() => {
      expect(screen.getByTestId("onboarding-modal")).toBeInTheDocument();
    });
  });

  it("calls onboard API when session exists with email", async () => {
    mockAuthState = {
      session: {
        user: {
          id: "1",
          email: "test@test.com",
          user_metadata: { full_name: "Test User" },
        },
      } as any,
      loading: false,
      user: { id: "1", email: "test@test.com" } as any,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/user/onboard", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-token-123",
        },
        body: JSON.stringify({
          email: "test@test.com",
          name: "Test User",
        }),
      });
    });
  });

  it("does not call onboard API when no session", async () => {
    mockAuthState = {
      session: null,
      loading: false,
      user: null,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    // Wait a tick to ensure any async effects would have run
    await new Promise((r) => setTimeout(r, 50));
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("does not call onboard API when no access token", async () => {
    mockGetSession.mockResolvedValue({
      data: { session: null },
    });

    mockAuthState = {
      session: {
        user: {
          id: "1",
          email: "test@test.com",
          user_metadata: {},
        },
      } as any,
      loading: false,
      user: { id: "1", email: "test@test.com" } as any,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    // Wait a tick to ensure any async effects would have run
    await new Promise((r) => setTimeout(r, 50));
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("uses name metadata fallback correctly", async () => {
    mockAuthState = {
      session: {
        user: {
          id: "1",
          email: "test@test.com",
          user_metadata: { name: "Fallback Name" },
        },
      } as any,
      loading: false,
      user: { id: "1", email: "test@test.com" } as any,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/user/onboard", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-token-123",
        },
        body: JSON.stringify({
          email: "test@test.com",
          name: "Fallback Name",
        }),
      });
    });
  });

  it("sends null name when no metadata available", async () => {
    mockAuthState = {
      session: {
        user: {
          id: "1",
          email: "test@test.com",
          user_metadata: {},
        },
      } as any,
      loading: false,
      user: { id: "1", email: "test@test.com" } as any,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/user/onboard", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-token-123",
        },
        body: JSON.stringify({
          email: "test@test.com",
          name: null,
        }),
      });
    });
  });

  it("handles onboard API errors gracefully", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch.mockRejectedValue(new Error("Network error"));

    mockAuthState = {
      session: {
        user: {
          id: "1",
          email: "test@test.com",
          user_metadata: {},
        },
      } as any,
      loading: false,
      user: { id: "1", email: "test@test.com" } as any,
      signOut: vi.fn(),
    };

    render(
      <AuthGate>
        <div data-testid="dashboard">Dashboard Content</div>
      </AuthGate>
    );

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        "Onboarding error:",
        expect.any(Error)
      );
    });

    consoleSpy.mockRestore();
  });
});
