import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

// Mock Supabase client
vi.mock("@/shared/lib/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
      signInWithOtp: vi.fn().mockResolvedValue({ error: null }),
      verifyOtp: vi.fn().mockResolvedValue({ error: null }),
    },
  },
}));

// Mock next/image
vi.mock("next/image", () => ({
  default: ({ alt, ...props }: any) => <img alt={alt || ""} {...props} />,
}));

import { LoginForm } from "@/modules/dashboard/login-form";
import { supabase } from "@/shared/lib/supabase/client";

describe("LoginForm", () => {
  beforeEach(() => {
    vi.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({
      data: { provider: "github", url: "https://github.com/login" },
      error: null,
    });
    vi.mocked(supabase.auth.signInWithOtp).mockResolvedValue({
      data: { user: null, session: null },
      error: null,
    });
    vi.mocked(supabase.auth.verifyOtp).mockResolvedValue({
      data: { user: null, session: null },
      error: null,
    });
  });

  describe("Initial form", () => {
    it("renders GitHub login button", () => {
      render(<LoginForm />);
      expect(
        screen.getByRole("button", { name: /continue with github/i })
      ).toBeInTheDocument();
    });

    it("renders Google login button", () => {
      render(<LoginForm />);
      expect(
        screen.getByRole("button", { name: /continue with google/i })
      ).toBeInTheDocument();
    });

    it("renders email input", () => {
      render(<LoginForm />);
      expect(
        screen.getByPlaceholderText("name@example.com")
      ).toBeInTheDocument();
    });

    it("renders send auth code button", () => {
      render(<LoginForm />);
      expect(
        screen.getByRole("button", { name: /send auth code/i })
      ).toBeInTheDocument();
    });

    it("renders Nixtla logo instead of welcome text", () => {
      render(<LoginForm />);
      expect(screen.getByAltText("Nixtla")).toBeInTheDocument();
      expect(screen.queryByText("Welcome to Nixtla")).not.toBeInTheDocument();
    });

    it("renders sign in subtitle", () => {
      render(<LoginForm />);
      expect(screen.getByText("Sign in to your dashboard")).toBeInTheDocument();
    });

    it("disables send auth code button when email is empty", () => {
      render(<LoginForm />);
      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      expect(sendButton).toBeDisabled();
    });

    it("enables send auth code button when email is valid", () => {
      render(<LoginForm />);
      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });
      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      expect(sendButton).not.toBeDisabled();
    });

    it("keeps send auth code disabled for invalid email", () => {
      render(<LoginForm />);
      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "notanemail" } });
      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      expect(sendButton).toBeDisabled();
    });
  });

  describe("OAuth flow", () => {
    it("disables all buttons when GitHub OAuth is clicked", async () => {
      vi.mocked(supabase.auth.signInWithOAuth).mockImplementation(
        () => new Promise(() => {})
      );

      render(<LoginForm />);
      const githubButton = screen.getByRole("button", {
        name: /continue with github/i,
      });
      fireEvent.click(githubButton);

      await waitFor(() => {
        expect(screen.getByText("Connecting...")).toBeInTheDocument();
      });

      const googleButton = screen.getByRole("button", {
        name: /connecting/i,
      });
      expect(googleButton).toBeDisabled();
    });

    it("shows error message on OAuth failure", async () => {
      vi.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({
        data: { provider: "github", url: null },
        error: {
          message: "OAuth failed",
          name: "AuthError",
          status: 500,
          code: "oauth_error",
          __isAuthError: true,
        } as any,
      });

      render(<LoginForm />);
      const githubButton = screen.getByRole("button", {
        name: /continue with github/i,
      });
      fireEvent.click(githubButton);

      await waitFor(() => {
        expect(screen.getByText("OAuth failed")).toBeInTheDocument();
      });
    });
  });

  describe("OTP flow", () => {
    it("shows OTP screen after sending auth code", async () => {
      render(<LoginForm />);

      // Enter email and submit
      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });

      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText("Enter verification code")).toBeInTheDocument();
      });
    });

    it("shows email address on OTP screen", async () => {
      render(<LoginForm />);

      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });

      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText("test@example.com")).toBeInTheDocument();
      });
    });

    it("shows resend code button on OTP screen", async () => {
      render(<LoginForm />);

      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });

      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /resend code/i })
        ).toBeInTheDocument();
      });
    });

    it("shows 'use a different email' back button on OTP screen", async () => {
      render(<LoginForm />);

      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });

      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /use a different email/i })
        ).toBeInTheDocument();
      });
    });

    it("returns to form when back button is clicked", async () => {
      render(<LoginForm />);

      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });

      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /use a different email/i })
        ).toBeInTheDocument();
      });

      const backButton = screen.getByRole("button", {
        name: /use a different email/i,
      });
      fireEvent.click(backButton);

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /send auth code/i })
        ).toBeInTheDocument();
      });
    });

    it("renders 6 OTP digit inputs", async () => {
      render(<LoginForm />);

      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });

      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      fireEvent.click(sendButton);

      await waitFor(() => {
        const digitInputs = screen.getAllByRole("textbox");
        expect(digitInputs).toHaveLength(6);
      });
    });

    it("shows error on OTP send failure", async () => {
      vi.mocked(supabase.auth.signInWithOtp).mockResolvedValue({
        data: { user: null, session: null },
        error: {
          message: "Rate limit exceeded",
          name: "AuthError",
          status: 429,
          code: "rate_limit",
          __isAuthError: true,
        } as any,
      });

      render(<LoginForm />);

      const emailInput = screen.getByPlaceholderText("name@example.com");
      fireEvent.change(emailInput, { target: { value: "test@example.com" } });

      const sendButton = screen.getByRole("button", {
        name: /send auth code/i,
      });
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText("Rate limit exceeded")).toBeInTheDocument();
      });
    });
  });
});
