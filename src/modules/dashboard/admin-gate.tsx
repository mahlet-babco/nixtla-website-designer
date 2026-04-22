"use client";

import { useAuth } from "@/shared/lib/supabase/auth-context";
import { LoginForm } from "./login-form";
import type { ReactNode } from "react";

const ALLOWED_DOMAIN = "@nixtla.io";

export function AdminGate({ children }: { children: ReactNode }) {
  const { session, user, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="overlay-center">
        <div className="animate-pulse text-ink-muted">Loading...</div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="overlay-center">
        <LoginForm />
      </div>
    );
  }

  const email = user?.email;
  if (!email || !email.endsWith(ALLOWED_DOMAIN)) {
    return (
      <div className="overlay-center">
        <div className="text-center space-y-4 max-w-md px-6">
          <h2 className="text-2xl font-semibold">Access Denied</h2>
          <p className="text-ink-muted">
            This area is restricted to Nixtla team members.
          </p>
          <button
            onClick={signOut}
            className="text-sm text-ink-muted underline hover:text-ink transition-colors"
          >
            Sign in with a different account
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
