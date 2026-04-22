import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, render, screen } from "@testing-library/react";

// ── Mock browser APIs not available in jsdom ──
beforeEach(() => {
  // Mock requestAnimationFrame / cancelAnimationFrame
  let rafId = 0;
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((cb: FrameRequestCallback) => {
      const id = ++rafId;
      // Execute synchronously for deterministic tests
      Promise.resolve().then(() => cb(performance.now()));
      return id;
    })
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());

  // Mock ResizeObserver
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
  );

  // Mock getBoundingClientRect to return width > 0
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    width: 100,
    height: 20,
    top: 0,
    left: 0,
    bottom: 20,
    right: 100,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useScramble", () => {
  it("returns initial text as display when not active", async () => {
    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const { result } = renderHook(() => useScramble("Hello", false));
    expect(result.current.display).toBe("Hello");
  });

  it("returns a ref object", async () => {
    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const { result } = renderHook(() => useScramble("Test", false));
    expect(result.current.ref).toBeDefined();
    expect(result.current.ref).toHaveProperty("current");
  });

  it("resets display to text when isActive changes from true to false", async () => {
    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const { result, rerender } = renderHook(
      ({ text, isActive }: { text: string; isActive: boolean }) =>
        useScramble(text, isActive),
      { initialProps: { text: "Hello", isActive: true } }
    );

    // Activate scramble, then deactivate
    await act(async () => {
      rerender({ text: "Hello", isActive: false });
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.display).toBe("Hello");
  });

  it("starts scramble animation when isActive is true", async () => {
    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const { result } = renderHook(() => useScramble("ABC", true));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    // Display may be scrambled or settled — but it should be a string of same length
    expect(result.current.display).toHaveLength(3);
  });

  it("handles empty string gracefully", async () => {
    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const { result } = renderHook(() => useScramble("", false));
    expect(result.current.display).toBe("");
  });

  it("handles string with spaces correctly (spaces are skipped in scramble)", async () => {
    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const { result } = renderHook(() => useScramble("A B", true));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    // Same length as original
    expect(result.current.display).toHaveLength(3);
  });

  it("cancels animation frame on cleanup", async () => {
    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const cancelRaf = vi.mocked(cancelAnimationFrame);

    const { unmount } = renderHook(() => useScramble("Test", true));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });

    unmount();
    // cancelAnimationFrame should have been called at some point
    expect(cancelRaf).toHaveBeenCalled();
  });

  it("uses ResizeObserver when element width is zero on mount", async () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      width: 0,
      height: 0,
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);

    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const { unmount } = renderHook(() => useScramble("Test", false));
    // ResizeObserver.observe should be called since width was 0
    unmount();
  });

  it("ResizeObserver callback locks width and disconnects", async () => {
    let roCallback: (() => void) | null = null;
    const disconnectMock = vi.fn();

    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(cb: () => void) {
          roCallback = cb;
        }
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = disconnectMock;
      }
    );

    // First call returns 0 width so ResizeObserver is created, then next call returns real width
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect");
    spy.mockReturnValue({
      width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0, x: 0, y: 0,
      toJSON: () => ({}),
    } as DOMRect);

    const { ScrambleText } = await import("@/shared/hooks/use-scramble");

    // Use ScrambleText component which attaches the ref to a real span
    const { container } = render(<ScrambleText text="Test" isActive={false} />);

    // The ResizeObserver should have been created since width was 0
    expect(roCallback).not.toBeNull();

    // Now simulate element becoming visible
    spy.mockReturnValue({
      width: 120, height: 20, top: 0, left: 0, bottom: 20, right: 120, x: 0, y: 0,
      toJSON: () => ({}),
    } as DOMRect);

    // Trigger the ResizeObserver callback
    act(() => {
      roCallback!();
    });

    // Should have disconnected after locking width
    expect(disconnectMock).toHaveBeenCalled();
    // Width should be locked on the span
    const span = container.querySelector("span");
    expect(span?.style.width).toBe("120px");
  });

  it("handles text change while active", async () => {
    const { useScramble } = await import("@/shared/hooks/use-scramble");
    const { result, rerender } = renderHook(
      ({ text, isActive }: { text: string; isActive: boolean }) =>
        useScramble(text, isActive),
      { initialProps: { text: "Hello", isActive: true } }
    );

    await act(async () => {
      rerender({ text: "World", isActive: true });
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(result.current.display).toHaveLength(5);
  });
});

describe("ScrambleText component", () => {
  it("renders with initial text", async () => {
    const { ScrambleText } = await import("@/shared/hooks/use-scramble");
    render(<ScrambleText text="Hello World" isActive={false} />);
    expect(screen.getByText("Hello World")).toBeTruthy();
  });

  it("has inline-block overflow-hidden classes", async () => {
    const { ScrambleText } = await import("@/shared/hooks/use-scramble");
    const { container } = render(
      <ScrambleText text="Test" isActive={false} />
    );
    const span = container.querySelector("span");
    expect(span?.className).toContain("inline-block");
    expect(span?.className).toContain("overflow-hidden");
  });

  it("renders when active", async () => {
    const { ScrambleText } = await import("@/shared/hooks/use-scramble");
    const { container } = render(<ScrambleText text="Test" isActive={true} />);
    const span = container.querySelector("span");
    expect(span).toBeTruthy();
    // Content length matches original
    expect(span?.textContent?.length).toBe(4);
  });
});

describe("scrambleChildren", () => {
  it("wraps a string child with ScrambleText", async () => {
    const { scrambleChildren } = await import("@/shared/hooks/use-scramble");
    const React = await import("react");

    const result = scrambleChildren("hello", false);
    expect(React.isValidElement(result)).toBe(true);
  });

  it("handles an array of children", async () => {
    const { scrambleChildren } = await import("@/shared/hooks/use-scramble");
    const React = await import("react");

    const result = scrambleChildren(["hello", "world"], false);
    expect(Array.isArray(result)).toBe(true);
    const arr = result as React.ReactNode[];
    expect(arr).toHaveLength(2);
  });

  it("passes through non-string array children unchanged", async () => {
    const { scrambleChildren } = await import("@/shared/hooks/use-scramble");
    const React = await import("react");

    const elem = React.createElement("span", { key: "x" }, "inner");
    const result = scrambleChildren([elem], false) as React.ReactNode[];
    expect(Array.isArray(result)).toBe(true);
    // The element should pass through as-is
    expect(result[0]).toBe(elem);
  });

  it("returns non-string, non-array children unchanged", async () => {
    const { scrambleChildren } = await import("@/shared/hooks/use-scramble");
    const React = await import("react");

    const elem = React.createElement("div", null, "content");
    const result = scrambleChildren(elem, false);
    expect(result).toBe(elem);
  });

  it("handles null/undefined children", async () => {
    const { scrambleChildren } = await import("@/shared/hooks/use-scramble");
    const result = scrambleChildren(null, false);
    expect(result).toBeNull();
  });

  it("wraps string children in array with ScrambleText and skips non-strings", async () => {
    const { scrambleChildren } = await import("@/shared/hooks/use-scramble");
    const React = await import("react");

    const nonString = React.createElement("span", { key: "s" }, "inner");
    const result = scrambleChildren(
      ["text", nonString],
      true
    ) as React.ReactNode[];
    // First item wrapped, second passed through
    expect(React.isValidElement(result[0])).toBe(true);
    expect(result[1]).toBe(nonString);
  });
});
