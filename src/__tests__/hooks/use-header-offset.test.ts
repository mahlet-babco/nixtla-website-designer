import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// We need to reset the module-level state (_dismissed, _listeners) between tests.
// Dynamic import + vi.resetModules() achieves this.

async function importModule() {
  const mod = await import("@/shared/hooks/use-header-offset");
  return mod;
}

describe("useHeaderOffset module", () => {
  beforeEach(async () => {
    // Reset module registry so _dismissed / _listeners are fresh
    const { vi } = await import("vitest");
    vi.resetModules();
  });

  describe("useAnnouncementBar", () => {
    it("returns dismissed=false initially", async () => {
      const { useAnnouncementBar } = await importModule();
      const { result } = renderHook(() => useAnnouncementBar());
      expect(result.current.dismissed).toBe(false);
    });

    it("returns dismissed=true after onDismiss is called", async () => {
      const { useAnnouncementBar } = await importModule();
      const { result } = renderHook(() => useAnnouncementBar());

      act(() => {
        result.current.onDismiss();
      });

      expect(result.current.dismissed).toBe(true);
    });

    it("onDismiss is the dismissAnnouncementBar function", async () => {
      const { useAnnouncementBar, dismissAnnouncementBar } =
        await importModule();
      const { result } = renderHook(() => useAnnouncementBar());
      expect(result.current.onDismiss).toBe(dismissAnnouncementBar);
    });
  });

  describe("dismissAnnouncementBar", () => {
    it("updates all mounted hooks when called externally", async () => {
      const { useAnnouncementBar, dismissAnnouncementBar } =
        await importModule();
      const hook1 = renderHook(() => useAnnouncementBar());
      const hook2 = renderHook(() => useAnnouncementBar());

      expect(hook1.result.current.dismissed).toBe(false);
      expect(hook2.result.current.dismissed).toBe(false);

      act(() => {
        dismissAnnouncementBar();
      });

      expect(hook1.result.current.dismissed).toBe(true);
      expect(hook2.result.current.dismissed).toBe(true);
    });

    it("new hooks pick up already-dismissed state", async () => {
      const { useAnnouncementBar, dismissAnnouncementBar } =
        await importModule();

      act(() => {
        dismissAnnouncementBar();
      });

      const { result } = renderHook(() => useAnnouncementBar());
      expect(result.current.dismissed).toBe(true);
    });
  });

  describe("useHeaderOffset", () => {
    it("returns default visible class when not dismissed", async () => {
      const { useHeaderOffset } = await importModule();
      const { result } = renderHook(() => useHeaderOffset());
      expect(result.current).toBe("top-30 md:top-26 lg:top-28");
    });

    it("returns default dismissed class after dismiss", async () => {
      const { useHeaderOffset, dismissAnnouncementBar } = await importModule();
      const { result } = renderHook(() => useHeaderOffset());

      act(() => {
        dismissAnnouncementBar();
      });

      expect(result.current).toBe("top-18 lg:top-20");
    });

    it("uses custom visible class from config", async () => {
      const { useHeaderOffset } = await importModule();
      const { result } = renderHook(() =>
        useHeaderOffset({ visible: "top-40" })
      );
      expect(result.current).toBe("top-40");
    });

    it("uses custom dismissed class from config", async () => {
      const { useHeaderOffset, dismissAnnouncementBar } = await importModule();
      const { result } = renderHook(() =>
        useHeaderOffset({ dismissed: "top-10" })
      );

      act(() => {
        dismissAnnouncementBar();
      });

      expect(result.current).toBe("top-10");
    });

    it("uses custom config for both states", async () => {
      const { useHeaderOffset, dismissAnnouncementBar } = await importModule();
      const { result } = renderHook(() =>
        useHeaderOffset({ dismissed: "top-5", visible: "top-50" })
      );

      expect(result.current).toBe("top-50");

      act(() => {
        dismissAnnouncementBar();
      });

      expect(result.current).toBe("top-5");
    });

    it("cleans up listener on unmount", async () => {
      const { useAnnouncementBar, dismissAnnouncementBar } =
        await importModule();
      const { result, unmount } = renderHook(() => useAnnouncementBar());

      expect(result.current.dismissed).toBe(false);
      unmount();

      // After unmount, calling dismiss should not throw
      act(() => {
        dismissAnnouncementBar();
      });
    });
  });
});
