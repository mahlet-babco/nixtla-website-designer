"use client";

import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from "react";
import { supabase } from "./client";
import type { Session, User } from "@supabase/supabase-js";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

interface AuthState {
  session: Session | null;
  loading: boolean;
}

type AuthAction =
  | { type: "SET_SESSION"; session: Session | null }
  | { type: "SIGN_OUT" };

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "SET_SESSION":
      return { session: action.session, loading: false };
    case "SIGN_OUT":
      return { session: null, loading: false };
  }
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    session: null,
    loading: true,
  });

  useEffect(() => {
    // On mount, restore session and identify user if already logged in.
    // We also verify the session against this Supabase project via getUser()
    // to avoid stale tokens from a different project (e.g. prod vs dev).
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        const { error: userError } = await supabase.auth.getUser();
        if (userError) {
          // Token is invalid for this Supabase project — clear it immediately.
          await supabase.auth.signOut();
          dispatch({ type: "SIGN_OUT" });
          return;
        }
      }

      dispatch({ type: "SET_SESSION", session });
      if (session?.user) {
        import("@/shared/lib/analytics").then(({ identify }) => {
          identify({
            id: session.user.id,
            email: session.user.email,
          });
        });
      }
    })().catch(() => {
      // Prevent unhandled promise rejections (e.g. network errors during
      // getSession) from surfacing as browser console errors.
      dispatch({ type: "SET_SESSION", session: null });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      dispatch({ type: "SET_SESSION", session });

      if (_event === "SIGNED_IN" && session?.user) {
        import("@/shared/lib/analytics").then(({ identify, track }) => {
          // Identify the user for all future events
          identify({
            id: session.user.id,
            email: session.user.email,
          });
          // Track the signup/login event
          track({
            event: "signup",
            properties: {
              method: session.user.app_metadata?.provider || "email",
              email_domain: session.user.email?.split("@")[1] || "",
            },
          });
        });
      }

      if (_event === "SIGNED_OUT") {
        import("@/shared/lib/analytics").then(({ resetIdentity }) => {
          resetIdentity();
        });
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    // Clear dev preview flag so the login page shows again on next visit
    if (typeof window !== "undefined") {
      localStorage.removeItem("nixtla_dev_preview_authed");
      window.dispatchEvent(new Event("nixtla-dev-signout"));
    }
    await supabase.auth.signOut();
    dispatch({ type: "SIGN_OUT" });
  };

  return (
    <AuthContext.Provider
      value={{
        user: state.session?.user ?? null,
        session: state.session,
        loading: state.loading,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
