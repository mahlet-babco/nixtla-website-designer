import { describe, it, expect, vi } from "vitest";

// Mock supabase client before any import that touches it
vi.mock("@/shared/lib/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      getSession: vi.fn(() => ({ data: { session: null } })),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
    })),
  },
}));

import {
  useUserTeam,
  useApiKeys,
  useUsageStats,
  useTeamMembers,
  useUserProfile,
} from "@/shared/hooks/use-dashboard-data";

describe("use-dashboard-data hooks", () => {
  it("exports useUserTeam as a function", () => {
    expect(typeof useUserTeam).toBe("function");
  });

  it("exports useApiKeys as a function", () => {
    expect(typeof useApiKeys).toBe("function");
  });

  it("exports useUsageStats as a function", () => {
    expect(typeof useUsageStats).toBe("function");
  });

  it("exports useTeamMembers as a function", () => {
    expect(typeof useTeamMembers).toBe("function");
  });

  it("exports useUserProfile as a function", () => {
    expect(typeof useUserProfile).toBe("function");
  });
});
