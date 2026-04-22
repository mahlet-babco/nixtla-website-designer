import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/"),
}));

vi.mock("@/shared/lib/links", () => ({
  getDashboardLink: vi.fn((pathname: string) => `/dashboard?from=${pathname}`),
}));

import { usePathname } from "next/navigation";
import { getDashboardLink } from "@/shared/lib/links";
import { useDashboardLink } from "@/shared/hooks/use-dashboard-link";

const mockUsePathname = vi.mocked(usePathname);
const mockGetDashboardLink = vi.mocked(getDashboardLink);

describe("useDashboardLink", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePathname.mockReturnValue("/");
    mockGetDashboardLink.mockImplementation(
      (pathname: string) => `/dashboard?from=${pathname}`
    );
  });

  it("calls getDashboardLink with the current pathname", () => {
    renderHook(() => useDashboardLink());
    expect(mockGetDashboardLink).toHaveBeenCalledWith("/");
  });

  it("returns the value from getDashboardLink", () => {
    const { result } = renderHook(() => useDashboardLink());
    expect(result.current).toBe("/dashboard?from=/");
  });

  it("uses the pathname from usePathname", () => {
    mockUsePathname.mockReturnValue("/pricing");
    const { result } = renderHook(() => useDashboardLink());
    expect(mockGetDashboardLink).toHaveBeenCalledWith("/pricing");
    expect(result.current).toBe("/dashboard?from=/pricing");
  });

  it("handles nested paths", () => {
    mockUsePathname.mockReturnValue("/blog/some-post");
    const { result } = renderHook(() => useDashboardLink());
    expect(result.current).toBe("/dashboard?from=/blog/some-post");
  });
});
