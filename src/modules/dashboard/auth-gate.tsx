"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import { supabase } from "@/shared/lib/supabase/client";
import { LoginPage } from "./login-form";
import { OnboardingModal } from "./onboarding-modal";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import type { ReactNode } from "react";

/** Max number of automatic retry attempts for the onboard API. */
const MAX_ONBOARD_RETRIES = 3;

/** Delay between retries (doubles each attempt). */
const RETRY_BASE_MS = 2_000;

const DEV_BYPASS =
  process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === "true" ||
  process.env.NODE_ENV === "development";

const DEV_SESSION_KEY = "nixtla_dev_preview_authed";
const DEV_PROFILE_KEY = "nixtla_dev_profile_done";

type ProfileData = {
  name: string;
  company: string;
  job_position: string;
  intended_use: string;
};

/** Welcome video modal shown once after first login. */
function WelcomeVideoModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-[90vw] sm:max-w-[90vw] max-h-[90vh] w-full p-0 overflow-hidden bg-black border-none [&>button]:text-white [&>button]:hover:opacity-70">
        <DialogTitle className="sr-only">Get Started with Nixtla</DialogTitle>
        <div className="aspect-video w-full">
          {open && (
            <iframe
              src="https://www.youtube.com/embed/9Dwa0SzctTU?autoplay=1"
              title="Get Started with Nixtla"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Local dev bypass — shows the real login form but adds a "Skip (dev)" link.
// After clicking skip, a localStorage flag persists the session across refreshes.
export function AuthGate({ children }: { children: ReactNode }) {
  if (DEV_BYPASS) {
    return <DevAuthGate>{children}</DevAuthGate>;
  }
  return <AuthGateInner>{children}</AuthGateInner>;
}

function DevAuthGate({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [profileDone, setProfileDone] = useState(false);

  useEffect(() => {
    setAuthed(localStorage.getItem(DEV_SESSION_KEY) === "true");
    setProfileDone(localStorage.getItem(DEV_PROFILE_KEY) === "true");

    // Re-check when another tab updates the auth flag
    const onStorage = (e: StorageEvent) => {
      if (e.key === DEV_SESSION_KEY) {
        setAuthed(e.newValue === "true");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Re-check when AuthProvider.signOut fires the dev-signout event (same tab)
  useEffect(() => {
    const onSignOut = () => {
      const isAuthed = localStorage.getItem(DEV_SESSION_KEY) === "true";
      setAuthed(isAuthed);
      if (!isAuthed) {
        // Clear profile flag so next login shows the full onboarding flow
        localStorage.removeItem(DEV_PROFILE_KEY);
        setProfileDone(false);
      }
    };
    window.addEventListener("nixtla-dev-signout", onSignOut);
    return () => window.removeEventListener("nixtla-dev-signout", onSignOut);
  }, []);

  const handleBypass = () => {
    localStorage.setItem(DEV_SESSION_KEY, "true");
    setAuthed(true);
  };

  // Still reading localStorage
  if (authed === null) {
    return (
      <div className="overlay-center">
        <img
          src="/img/logo/icon-black.svg"
          alt="Loading"
          className="h-10 w-10 animate-pulse-icon dark:invert"
        />
      </div>
    );
  }

  if (!authed) {
    return <LoginPage onDevBypass={handleBypass} />;
  }

  // Show welcome video once after first login
  if (!profileDone) {
    return (
      <>
        <div className="pointer-events-none opacity-40">{children}</div>
        <WelcomeVideoModal
          open={true}
          onClose={() => {
            localStorage.setItem(DEV_PROFILE_KEY, "true");
            setProfileDone(true);
          }}
        />
      </>
    );
  }

  return <>{children}</>;
}

function AuthGateInner({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const onboardedRef = useRef(false);
  const [showWelcomeVideo, setShowWelcomeVideo] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [onboardError, setOnboardError] = useState<string | null>(null);
  const retryCountRef = useRef(0);

  // Run onboarding (create user + team if new) then check profile completeness
  useEffect(() => {
    let cancelled = false;

    // Reset state on every effect run (e.g. when email changes) to avoid
    // stale values from a previous session leaking through.
    onboardedRef.current = false;
    retryCountRef.current = 0;
    setShowWelcomeVideo(false);
    setOnboardError(null);
    setCheckingProfile(true);

    /** Schedule a retry with exponential backoff, or show an error if exhausted. */
    function scheduleRetry(onRetry: () => void) {
      if (!cancelled && retryCountRef.current < MAX_ONBOARD_RETRIES) {
        const delay = RETRY_BASE_MS * 2 ** retryCountRef.current;
        retryCountRef.current += 1;
        setTimeout(() => {
          if (!cancelled) onRetry();
        }, delay);
        return true; // retry scheduled
      }

      // All retries exhausted — show error
      if (!cancelled) {
        setOnboardError(
          "Unable to set up your account. Please refresh the page or try again later."
        );
        setCheckingProfile(false);
      }
      return false; // no retry, gave up
    }

    async function onboardAndCheck() {
      if (!session?.user?.email) {
        if (!cancelled) setCheckingProfile(false);
        return;
      }

      setOnboardError(null);

      try {
        // Skip the onboard API call if already completed (idempotent,
        // but avoids unnecessary round-trips on profile-check retries)
        if (!onboardedRef.current) {
          const {
            data: { session: currentSession },
          } = await supabase.auth.getSession();
          const token = currentSession?.access_token;
          if (!token) {
            if (!cancelled) setCheckingProfile(false);
            return;
          }

          // Run onboarding (no-op server-side if already exists)
          const res = await fetch("/api/user/onboard", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              email: session.user.email,
              name:
                session.user.user_metadata?.full_name ||
                session.user.user_metadata?.name ||
                null,
            }),
          });

          if (cancelled) return;

          if (!res.ok) {
            const errorText = await res.text();
            console.error("Onboarding failed:", res.status, errorText);
            scheduleRetry(onboardAndCheck);
            return;
          }

          // Mark onboarded so retries from the profile-check below
          // don't re-call the onboard API unnecessarily
          if (!cancelled) {
            onboardedRef.current = true;
            retryCountRef.current = 0;
          }
        }

        // Check if user has filled their profile (name at minimum).
        const { data: userData } = await supabase
          .from("users")
          .select("name")
          .eq("email", session.user.email)
          .single();

        if (!cancelled) {
          if (!userData?.name || userData.name.trim() === "") {
            setNeedsProfile(true);
          } else {
            setNeedsProfile(false);
          }
          setCheckingProfile(false);
        }
      } catch (err) {
        console.error("Onboarding error:", err);
        scheduleRetry(onboardAndCheck);
      }
    }
    onboardAndCheck();

    return () => {
      cancelled = true;
    };
  }, [session?.user?.email]);

  async function handleProfileComplete(data: ProfileData) {
    if (!session?.user?.email) return;

    const { error } = await supabase
      .from("users")
      .update({
        name: data.name,
        details: {
          company: data.company,
          job_position: data.job_position,
          intended_use: data.intended_use,
        },
      })
      .eq("email", session.user.email);

    if (error) throw error;

    setNeedsProfile(false);
  }

  if (loading) {
    return (
      <div className="overlay-center">
        <img
          src="/img/logo/icon-black.svg"
          alt="Loading"
          className="h-10 w-10 animate-pulse-icon dark:invert"
        />
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  // Still checking profile — show loading (blocks dashboard flash)
  if (checkingProfile) {
    return (
      <div className="overlay-center">
        <img
          src="/img/logo/icon-black.svg"
          alt="Loading"
          className="h-10 w-10 animate-pulse-icon dark:invert"
        />
      </div>
    );
  }

  // Onboarding failed after retries — block access and show error
  if (onboardError) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-canvas px-4 text-center">
        <img
          src="/img/logo/icon-black.svg"
          alt="Nixtla"
          className="h-10 w-10 dark:invert"
        />
        <p className="text-sm text-ink-muted max-w-sm">{onboardError}</p>
        <button
          onClick={() => window.location.reload()}
          className="text-sm underline text-ink hover:text-brand"
        >
          Refresh page
        </button>
      </div>
    );
  }

  // Show onboarding modal over dimmed dashboard
  if (needsProfile) {
    return (
      <>
        <div className="pointer-events-none opacity-40">{children}</div>
        <OnboardingModal open={true} onComplete={handleProfileComplete} />
      </>
    );
  }

  return <>{children}</>;
}
