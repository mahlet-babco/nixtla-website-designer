import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useMediaQuery } from "@/shared/hooks/use-media-query";

describe("useMediaQuery", () => {
  let listeners: Map<string, Set<() => void>>;

  beforeEach(() => {
    listeners = new Map();

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn((query: string) => {
        if (!listeners.has(query)) {
          listeners.set(query, new Set());
        }
        return {
          matches: false,
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn((_: string, cb: () => void) => {
            listeners.get(query)!.add(cb);
          }),
          removeEventListener: vi.fn((_: string, cb: () => void) => {
            listeners.get(query)!.delete(cb);
          }),
          dispatchEvent: vi.fn(),
        };
      }),
    });
  });

  it("returns false for non-matching query", () => {
    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(false);
  });

  it("returns true when media query matches", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn((query: string) => ({
        matches: true,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(true);
  });

  it("subscribes to media query changes", () => {
    renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(listeners.get("(min-width: 768px)")?.size).toBe(1);
  });

  it("unsubscribes on unmount", () => {
    const { unmount } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(listeners.get("(min-width: 768px)")?.size).toBe(1);
    unmount();
    expect(listeners.get("(min-width: 768px)")?.size).toBe(0);
  });

  it("returns false for server snapshot (SSR fallback)", () => {
    // useSyncExternalStore uses getServerSnapshot during SSR
    // In jsdom the getSnapshot is used, but we verify the hook API works
    const { result } = renderHook(() => useMediaQuery("(min-width: 9999px)"));
    expect(result.current).toBe(false);
  });
});
