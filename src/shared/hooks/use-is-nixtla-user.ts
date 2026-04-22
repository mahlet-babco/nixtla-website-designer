import { useAuth } from "@/shared/lib/supabase/auth-context";

const NIXTLA_DOMAIN = "@nixtla.io";

/**
 * Returns true if the current authenticated user has a @nixtla.io email.
 * Use this to gate internal-only dashboard features.
 */
export function useIsNixtlaUser(): boolean {
  const { user, loading } = useAuth();
  if (loading || !user?.email) return false;
  return user.email.endsWith(NIXTLA_DOMAIN);
}
