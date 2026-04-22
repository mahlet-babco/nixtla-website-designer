import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import GlobalError from "@/app/global-error";
import { NotFoundTracker } from "@/shared/components/tracker-metrics/not-found-tracker";

vi.mock("@/shared/lib/analytics", () => ({ captureError: vi.fn(), track: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/some-page",
}));

import { captureError, track } from "@/shared/lib/analytics";

beforeEach(() => vi.clearAllMocks());

describe("GlobalError", () => {
  it("calls captureError on mount", () => {
    const error = new Error("Test error");
    render(<GlobalError error={error} reset={() => {}} />);
    expect(captureError).toHaveBeenCalledWith(
      error,
      expect.objectContaining({ path: "/some-page" })
    );
  });

  it("renders a retry button", () => {
    const { getByRole } = render(
      <GlobalError error={new Error("x")} reset={() => {}} />
    );
    expect(getByRole("button", { name: /try again/i })).toBeTruthy();
  });
});

describe("NotFoundTracker", () => {
  it("calls track with page_not_found on mount", () => {
    render(<NotFoundTracker />);
    expect(track).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "page_not_found",
        properties: expect.objectContaining({ path: "/some-page" }),
      })
    );
  });
});
