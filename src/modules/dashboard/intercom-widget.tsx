"use client";

import { useEffect } from "react";
import { useAuth } from "@/shared/lib/supabase/auth-context";

declare global {
  interface Window {
    Intercom?: (...args: unknown[]) => void;
    intercomSettings?: Record<string, unknown>;
  }
}

const INTERCOM_APP_ID = "j7y9c2ep";

/**
 * Loads the Intercom Messenger widget.
 *
 * The Intercom script auto-boots from `window.intercomSettings` when it loads,
 * so we must NOT call `boot` ourselves — that causes a 409 (Conflict).
 * We only call `update` after the script is already running.
 */
export function IntercomWidget() {
  const { user } = useAuth();

  useEffect(() => {
    const settings: Record<string, unknown> = {
      api_base: "https://api-iam.intercom.io",
      app_id: INTERCOM_APP_ID,
      hide_default_launcher: false,
      alignment: "right",
    };

    if (user?.email) {
      settings.user_id = user.id;
      settings.email = user.email;
      settings.name =
        user.user_metadata?.full_name || user.user_metadata?.name || undefined;
    }

    // Set settings — the script reads these on load and auto-boots
    window.intercomSettings = settings;

    if (!document.getElementById("intercom-script")) {
      // First load: inject the script. It will auto-boot from intercomSettings.
      const script = document.createElement("script");
      script.id = "intercom-script";
      script.async = true;
      script.defer = true;
      script.src = `https://widget.intercom.io/widget/${INTERCOM_APP_ID}`;
      document.head.appendChild(script);
    } else if (typeof window.Intercom === "function") {
      // Script already loaded — push updated settings
      window.Intercom("update", settings);
    }
  }, [user?.id, user?.email, user?.user_metadata?.full_name, user?.user_metadata?.name]);

  // Shutdown only on full unmount (leaving the dashboard)
  useEffect(() => {
    return () => {
      if (typeof window.Intercom === "function") {
        window.Intercom("shutdown");
      }
    };
  }, []);

  return null;
}
