import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useInViewAnimation } from "@/shared/hooks/use-in-view";
import React from "react";

describe("useInViewAnimation", () => {
  let observeCallback:
    | ((entries: Partial<IntersectionObserverEntry>[]) => void)
    | null;
  let mockDisconnect: ReturnType<typeof vi.fn>;
  let constructorSpy: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;

  beforeEach(() => {
    observeCallback = null;
    mockDisconnect = vi.fn();
    constructorSpy = vi.fn();

    // Use a real class so `new IntersectionObserver()` works with Reflect.construct
    class MockIntersectionObserver {
      constructor(
        callback: IntersectionObserverCallback,
        options?: IntersectionObserverInit
      ) {
        constructorSpy(callback, options);
        observeCallback = callback as unknown as typeof observeCallback;
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = mockDisconnect;
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = "";
      thresholds = [];
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });

  it("returns hasAnimated=false initially", () => {
    const div = document.createElement("div");
    const { result } = renderHook(() => {
      const ref = React.useRef(div);
      return useInViewAnimation(ref);
    });
    expect(result.current.hasAnimated).toBe(false);
  });

  it("sets hasAnimated=true when element intersects", () => {
    const div = document.createElement("div");
    const { result } = renderHook(() => {
      const ref = React.useRef(div);
      return useInViewAnimation(ref);
    });

    act(() => {
      observeCallback?.([{ isIntersecting: true }]);
    });

    expect(result.current.hasAnimated).toBe(true);
  });

  it("disconnects observer when once=true and element intersects", () => {
    const div = document.createElement("div");
    renderHook(() => {
      const ref = React.useRef(div);
      return useInViewAnimation(ref, { once: true });
    });

    act(() => {
      observeCallback?.([{ isIntersecting: true }]);
    });

    expect(mockDisconnect).toHaveBeenCalled();
  });

  it("resets hasAnimated when once=false and element leaves viewport", () => {
    const div = document.createElement("div");
    const { result } = renderHook(() => {
      const ref = React.useRef(div);
      return useInViewAnimation(ref, { once: false });
    });

    act(() => {
      observeCallback?.([{ isIntersecting: true }]);
    });
    expect(result.current.hasAnimated).toBe(true);

    act(() => {
      observeCallback?.([{ isIntersecting: false }]);
    });
    expect(result.current.hasAnimated).toBe(false);
  });

  it("uses default threshold of 0.1", () => {
    const div = document.createElement("div");
    renderHook(() => {
      const ref = React.useRef(div);
      return useInViewAnimation(ref);
    });

    expect(constructorSpy).toHaveBeenCalledWith(expect.any(Function), {
      threshold: 0.1,
    });
  });

  it("uses custom threshold", () => {
    const div = document.createElement("div");
    renderHook(() => {
      const ref = React.useRef(div);
      return useInViewAnimation(ref, { threshold: 0.5 });
    });

    expect(constructorSpy).toHaveBeenCalledWith(expect.any(Function), {
      threshold: 0.5,
    });
  });

  it("handles null ref gracefully", () => {
    const { result } = renderHook(() => {
      const ref = React.useRef(null);
      return useInViewAnimation(ref);
    });
    expect(result.current.hasAnimated).toBe(false);
  });

  it("does not reset hasAnimated when once=true (default) and element leaves viewport", () => {
    const div = document.createElement("div");
    const { result } = renderHook(() => {
      const ref = React.useRef(div);
      return useInViewAnimation(ref);
    });

    // Element enters viewport
    act(() => {
      observeCallback?.([{ isIntersecting: true }]);
    });
    expect(result.current.hasAnimated).toBe(true);

    // Element leaves viewport — with once=true (default), hasAnimated should stay true
    act(() => {
      observeCallback?.([{ isIntersecting: false }]);
    });
    expect(result.current.hasAnimated).toBe(true);
  });
});
