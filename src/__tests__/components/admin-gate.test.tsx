import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

let mockAuthState = {
  session: null,
  loading: false,
  user: null,
  signOut: vi.fn(),
};

vi.mock("@/shared/lib/supabase/auth-context", () => ({
  useAuth: () => mockAuthState,
}));

vi.mock("@/modules/dashboard/login-form", () => ({
  LoginForm: () => <div data-testid="login-form">Login Form</div>,
}));

import { AdminGate } from "@/modules/dashboard/admin-gate";

describe("AdminGate", () => {
  beforeEach(() => {
    mockAuthState = {
      session: null,
      loading: false,
      user: null,
      signOut: vi.fn(),
    };
  });

  it("shows loading state when loading", () => {
    mockAuthState = {
      session: null,
      loading: true,
      user: null,
      signOut: vi.fn(),
    };
    render(
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
    );
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows login form when no session", () => {
    mockAuthState = {
      session: null,
      loading: false,
      user: null,
      signOut: vi.fn(),
    };
    render(
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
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
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
    );
    expect(screen.queryByTestId("admin")).not.toBeInTheDocument();
    expect(screen.queryByText("Admin Content")).not.toBeInTheDocument();
  });

  it("renders children when user email is @nixtla.io", () => {
    mockAuthState = {
      session: { user: { id: "1" } } as any,
      loading: false,
      user: { id: "1", email: "admin@nixtla.io" } as any,
      signOut: vi.fn(),
    };
    render(
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
    );
    expect(screen.getByTestId("admin")).toBeInTheDocument();
    expect(screen.queryByText("Access Denied")).not.toBeInTheDocument();
  });

  it("shows Access Denied when user email is not @nixtla.io", () => {
    mockAuthState = {
      session: { user: { id: "1" } } as any,
      loading: false,
      user: { id: "1", email: "user@example.com" } as any,
      signOut: vi.fn(),
    };
    render(
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
    );
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
    expect(screen.queryByTestId("admin")).not.toBeInTheDocument();
  });

  it("shows Access Denied when user email is null", () => {
    mockAuthState = {
      session: { user: { id: "1" } } as any,
      loading: false,
      user: { id: "1", email: null } as any,
      signOut: vi.fn(),
    };
    render(
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
    );
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
  });

  it("shows Access Denied when user email is undefined", () => {
    mockAuthState = {
      session: { user: { id: "1" } } as any,
      loading: false,
      user: { id: "1", email: undefined } as any,
      signOut: vi.fn(),
    };
    render(
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
    );
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
  });

  it("shows Access Denied for similar domain like @nixtla.io.fake.com", () => {
    mockAuthState = {
      session: { user: { id: "1" } } as any,
      loading: false,
      user: { id: "1", email: "admin@nixtla.io.fake.com" } as any,
      signOut: vi.fn(),
    };
    render(
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
    );
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
  });

  it("shows sign out button on Access Denied screen", () => {
    mockAuthState = {
      session: { user: { id: "1" } } as any,
      loading: false,
      user: { id: "1", email: "user@gmail.com" } as any,
      signOut: vi.fn(),
    };
    render(
      <AdminGate>
        <div data-testid="admin">Admin Content</div>
      </AdminGate>
    );
    expect(
      screen.getByText("Sign in with a different account")
    ).toBeInTheDocument();
  });
});
