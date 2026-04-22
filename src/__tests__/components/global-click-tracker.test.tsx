import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/react";
import { GlobalClickTracker } from "@/shared/components/tracker-metrics/global-click-tracker";

vi.mock("@/shared/lib/analytics", () => ({
  track: vi.fn(),
}));

import { track } from "@/shared/lib/analytics";

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("GlobalClickTracker", () => {
  it("renders nothing", () => {
    const { container } = render(<GlobalClickTracker />);
    expect(container.firstChild).toBeNull();
  });

  it("calls track() when clicking an element with data-track-event", () => {
    render(<GlobalClickTracker />);
    const btn = document.createElement("button");
    btn.dataset.trackEvent = "cta_click";
    btn.dataset.trackLabel = "hero_cta";
    btn.dataset.trackSection = "hero";
    document.body.appendChild(btn);

    fireEvent.click(btn);

    expect(track).toHaveBeenCalledWith({
      event: "cta_click",
      properties: { label: "hero_cta", section: "hero" },
    });

    document.body.removeChild(btn);
  });

  it("does NOT call track() when clicking an element without data-track-event", () => {
    render(<GlobalClickTracker />);
    const btn = document.createElement("button");
    document.body.appendChild(btn);

    fireEvent.click(btn);

    expect(track).not.toHaveBeenCalled();

    document.body.removeChild(btn);
  });

  it("bubbles up to ancestor with data-track-event when child is clicked", () => {
    render(<GlobalClickTracker />);
    const parent = document.createElement("a");
    parent.dataset.trackEvent = "nav_link_clicked";
    parent.dataset.trackLabel = "pricing";
    const child = document.createElement("span");
    parent.appendChild(child);
    document.body.appendChild(parent);

    fireEvent.click(child);

    expect(track).toHaveBeenCalledWith({
      event: "nav_link_clicked",
      properties: { label: "pricing" },
    });

    document.body.removeChild(parent);
  });

  it("removes the event listener on unmount", () => {
    const spy = vi.spyOn(document, "removeEventListener");
    const { unmount } = render(<GlobalClickTracker />);
    unmount();
    expect(spy).toHaveBeenCalledWith("click", expect.any(Function));
    spy.mockRestore();
  });

  it("does not throw when e.target is a non-Element node", () => {
    render(<GlobalClickTracker />);
    // Simulate a click event with a text node as target (non-Element)
    const textNode = document.createTextNode("hello");
    const event = new MouseEvent("click", { bubbles: true });
    Object.defineProperty(event, "target", {
      value: textNode,
      writable: false,
    });
    expect(() => document.dispatchEvent(event)).not.toThrow();
    expect(track).not.toHaveBeenCalled();
  });
});
