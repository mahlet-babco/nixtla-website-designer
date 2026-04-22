import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCarouselNav } from "@/shared/hooks/use-carousel-nav";

function createMockApi() {
  const listeners: Record<string, (() => void)[]> = {};
  return {
    canScrollPrev: vi.fn(() => false),
    canScrollNext: vi.fn(() => true),
    scrollPrev: vi.fn(),
    scrollNext: vi.fn(),
    on: vi.fn((event: string, cb: () => void) => {
      (listeners[event] ??= []).push(cb);
    }),
    off: vi.fn(),
    _emit(event: string) {
      listeners[event]?.forEach((cb) => cb());
    },
  };
}

describe("useCarouselNav", () => {
  it("returns initial state with no api", () => {
    const { result } = renderHook(() => useCarouselNav());
    expect(result.current.api).toBeUndefined();
    expect(result.current.canScrollPrev).toBe(false);
    expect(result.current.canScrollNext).toBe(false);
    expect(result.current.canScroll).toBe(false);
  });

  it("updates scroll state when api is set", () => {
    const mockApi = createMockApi();
    const { result } = renderHook(() => useCarouselNav());

    act(() => {
      result.current.setApi(mockApi as any);
    });

    expect(result.current.canScrollPrev).toBe(false);
    expect(result.current.canScrollNext).toBe(true);
    expect(result.current.canScroll).toBe(true);
  });

  it("calls scrollPrev and scrollNext on api", () => {
    const mockApi = createMockApi();
    const { result } = renderHook(() => useCarouselNav());

    act(() => {
      result.current.setApi(mockApi as any);
    });

    act(() => {
      result.current.scrollPrev();
      result.current.scrollNext();
    });

    expect(mockApi.scrollPrev).toHaveBeenCalled();
    expect(mockApi.scrollNext).toHaveBeenCalled();
  });

  it("registers select and reInit event listeners", () => {
    const mockApi = createMockApi();
    const { result } = renderHook(() => useCarouselNav());

    act(() => {
      result.current.setApi(mockApi as any);
    });

    expect(mockApi.on).toHaveBeenCalledWith("select", expect.any(Function));
    expect(mockApi.on).toHaveBeenCalledWith("reInit", expect.any(Function));
  });

  it("updates state on select event", () => {
    const mockApi = createMockApi();
    const { result } = renderHook(() => useCarouselNav());

    act(() => {
      result.current.setApi(mockApi as any);
    });

    // Change mock return values and emit
    mockApi.canScrollPrev.mockReturnValue(true);
    mockApi.canScrollNext.mockReturnValue(false);

    act(() => {
      mockApi._emit("select");
    });

    expect(result.current.canScrollPrev).toBe(true);
    expect(result.current.canScrollNext).toBe(false);
  });
});
