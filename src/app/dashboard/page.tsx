"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Dashboard index page.
 *
 * Redirects to /dashboard/api-keys once AuthGate confirms the user is
 * authenticated. Must be a client component — a server redirect() would fire
 * before AuthGate mounts, causing an infinite loop with proxy.ts.
 *
 * Uses an empty dependency array so the redirect fires exactly once on mount,
 * regardless of router reference stability.
 */
export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/api-keys");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
