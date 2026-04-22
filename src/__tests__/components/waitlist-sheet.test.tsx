import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

let mockSearchParams = new URLSearchParams();
const mockPathname = "/genai";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));

vi.mock("@/shared/components/ui/custom-sheet", () => ({
  default: ({ open, onOpenChange, children }: any) =>
    open ? (
      <div data-testid="custom-sheet">
        <button data-testid="close-sheet" onClick={() => onOpenChange(false)}>
          Close
        </button>
        {children}
      </div>
    ) : null,
}));

vi.mock("@/modules/forms/form-hubspot", () => ({
  default: ({ config }: any) => <div data-testid="waitlist-form">Waitlist Form: {config?.formId}</div>,
}));

import WaitlistSheet from "@/shared/components/waitlist-sheet/waitlist-sheet";

describe("WaitlistSheet", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
    vi.spyOn(window.history, "replaceState").mockImplementation(() => {});
  });

  it("does not render sheet when waitlistSheet param is absent", () => {
    render(<WaitlistSheet />);
    expect(screen.queryByTestId("custom-sheet")).not.toBeInTheDocument();
  });

  it("renders sheet when waitlistSheet=true param is present", () => {
    mockSearchParams = new URLSearchParams("waitlistSheet=true");
    render(<WaitlistSheet />);
    expect(screen.getByTestId("custom-sheet")).toBeInTheDocument();
    expect(screen.getByTestId("waitlist-form")).toBeInTheDocument();
  });

  it("uses history.replaceState when closing to avoid scroll to top", () => {
    mockSearchParams = new URLSearchParams("waitlistSheet=true");
    render(<WaitlistSheet />);

    const closeBtn = screen.getByTestId("close-sheet");
    fireEvent.click(closeBtn);

    expect(window.history.replaceState).toHaveBeenCalledWith(
      null,
      "",
      mockPathname
    );
  });

  it("preserves other query params when closing", () => {
    mockSearchParams = new URLSearchParams("waitlistSheet=true&other=value");
    render(<WaitlistSheet />);

    const closeBtn = screen.getByTestId("close-sheet");
    fireEvent.click(closeBtn);

    expect(window.history.replaceState).toHaveBeenCalledWith(
      null,
      "",
      `${mockPathname}?other=value`
    );
  });
});
