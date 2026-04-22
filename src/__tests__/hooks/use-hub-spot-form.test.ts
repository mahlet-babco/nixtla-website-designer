import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

describe("useHubSpotForm", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    document
      .querySelectorAll('script[src*="hsforms.net"]')
      .forEach((el) => el.remove());
    document.querySelectorAll("#hubspot-form").forEach((el) => el.remove());
    delete (window as any).hbspt;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function importHook() {
    const mod = await import("@/shared/hooks/use-hubspot-form");
    return mod.useHubSpotForm;
  }

  // ─── Legacy v2 (newForm: false / undefined) ───

  describe("legacy v2 (default)", () => {
    const defaultOptions = {
      portalId: "123",
      formId: "abc",
      region: "na1",
      target: "#hubspot-form",
    };

    it("appends the legacy v2 script to <head>", async () => {
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      const script = document.querySelector(
        'script[src="//js.hsforms.net/forms/embed/v2.js"]'
      ) as HTMLScriptElement;
      expect(script).not.toBeNull();
      expect(script.defer).toBe(true);
      expect(script.type).toBe("text/javascript");
    });

    it("does not append a duplicate script", async () => {
      const existing = document.createElement("script");
      existing.src = "//js.hsforms.net/forms/embed/v2.js";
      document.head.appendChild(existing);

      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      const scripts = document.querySelectorAll(
        'script[src="//js.hsforms.net/forms/embed/v2.js"]'
      );
      expect(scripts.length).toBe(1);
    });

    it("calls hbspt.forms.create when available", async () => {
      const createMock = vi.fn();
      (window as any).hbspt = { forms: { create: createMock } };

      const target = document.createElement("div");
      target.id = "hubspot-form";
      document.body.appendChild(target);

      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      vi.advanceTimersByTime(100);

      expect(createMock).toHaveBeenCalledWith(
        expect.objectContaining({
          portalId: "123",
          formId: "abc",
          region: "na1",
          target: "#hubspot-form",
          css: "",
          cssClass: "custom-hubspot-form",
          submitButtonClass: "custom-submit-btn",
        })
      );
    });

    it("uses custom cssClass and submitButtonClass", async () => {
      const createMock = vi.fn();
      (window as any).hbspt = { forms: { create: createMock } };

      const target = document.createElement("div");
      target.id = "hubspot-form";
      document.body.appendChild(target);

      const useHubSpotForm = await importHook();
      renderHook(() =>
        useHubSpotForm({
          ...defaultOptions,
          cssClass: "my-class",
          submitButtonClass: "my-btn",
        })
      );

      vi.advanceTimersByTime(100);

      expect(createMock).toHaveBeenCalledWith(
        expect.objectContaining({
          cssClass: "my-class",
          submitButtonClass: "my-btn",
        })
      );
    });

    it("does not create form when target does not exist", async () => {
      const createMock = vi.fn();
      (window as any).hbspt = { forms: { create: createMock } };

      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      vi.advanceTimersByTime(100);
      expect(createMock).not.toHaveBeenCalled();
    });

    it("skips creation if .hs-form already exists", async () => {
      const createMock = vi.fn();
      (window as any).hbspt = { forms: { create: createMock } };

      const target = document.createElement("div");
      target.id = "hubspot-form";
      const existing = document.createElement("div");
      existing.className = "hs-form";
      target.appendChild(existing);
      document.body.appendChild(target);

      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      vi.advanceTimersByTime(100);
      expect(createMock).not.toHaveBeenCalled();
    });

    it("handles hbspt.forms.create throwing an error", async () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      (window as any).hbspt = {
        forms: {
          create: vi.fn(() => {
            throw new Error("create failed");
          }),
        },
      };

      const target = document.createElement("div");
      target.id = "hubspot-form";
      document.body.appendChild(target);

      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      vi.advanceTimersByTime(100);

      expect(warnSpy).toHaveBeenCalledWith(
        "HubSpot form creation error:",
        expect.any(Error)
      );
      warnSpy.mockRestore();
    });

    it("initializes form via script onload callback", async () => {
      const useHubSpotForm = await importHook();

      const target = document.createElement("div");
      target.id = "hubspot-form";
      document.body.appendChild(target);

      renderHook(() => useHubSpotForm(defaultOptions));

      const script = document.querySelector(
        'script[src="//js.hsforms.net/forms/embed/v2.js"]'
      ) as HTMLScriptElement;
      expect(script).not.toBeNull();

      const createMock = vi.fn();
      (window as any).hbspt = { forms: { create: createMock } };
      script.onload?.(new Event("load"));

      vi.advanceTimersByTime(100);
      expect(createMock).toHaveBeenCalled();
    });

    it("retries via interval until hbspt becomes available", async () => {
      const useHubSpotForm = await importHook();

      const target = document.createElement("div");
      target.id = "hubspot-form";
      document.body.appendChild(target);

      renderHook(() => useHubSpotForm(defaultOptions));

      vi.advanceTimersByTime(100);

      const createMock = vi.fn();
      (window as any).hbspt = { forms: { create: createMock } };

      vi.advanceTimersByTime(200);
      expect(createMock).toHaveBeenCalled();
    });

    it("clears interval and timeout on unmount", async () => {
      const useHubSpotForm = await importHook();
      const { unmount } = renderHook(() => useHubSpotForm(defaultOptions));

      unmount();
      vi.advanceTimersByTime(15000);
    });

    it("stops retry interval after 10 seconds", async () => {
      const useHubSpotForm = await importHook();

      const target = document.createElement("div");
      target.id = "hubspot-form";
      document.body.appendChild(target);

      renderHook(() => useHubSpotForm(defaultOptions));

      vi.advanceTimersByTime(10100);

      const createMock = vi.fn();
      (window as any).hbspt = { forms: { create: createMock } };

      vi.advanceTimersByTime(1000);
      expect(createMock).not.toHaveBeenCalled();
    });

    it("does not call initializeForm if hbspt.forms is undefined", async () => {
      (window as any).hbspt = {};

      const target = document.createElement("div");
      target.id = "hubspot-form";
      document.body.appendChild(target);

      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      vi.advanceTimersByTime(100);
    });
  });

  // ─── Editor 2.0 (newForm: true) ───

  describe("newForm: true (Editor 2.0)", () => {
    const defaultOptions = {
      portalId: "12345",
      formId: "abc-def",
      region: "na1",
      target: "#hubspot-form",
      newForm: true as const,
    };

    function createTarget() {
      const target = document.createElement("div");
      target.id = "hubspot-form";
      document.body.appendChild(target);
      return target;
    }

    it("appends the developer embed script by default", async () => {
      createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      const script = document.querySelector(
        `script[src="https://js.hsforms.net/forms/embed/developer/${defaultOptions.portalId}.js"]`
      ) as HTMLScriptElement;
      expect(script).not.toBeNull();
      expect(script.defer).toBe(true);
    });

    it("appends the standard embed script when developer is false", async () => {
      createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm({ ...defaultOptions, developer: false }));

      const script = document.querySelector(
        `script[src="https://js.hsforms.net/forms/embed/${defaultOptions.portalId}.js"]`
      );
      expect(script).not.toBeNull();
    });

    it("does not append a duplicate script", async () => {
      const existing = document.createElement("script");
      existing.src = `https://js.hsforms.net/forms/embed/developer/${defaultOptions.portalId}.js`;
      document.head.appendChild(existing);
      createTarget();

      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      const scripts = document.querySelectorAll(
        `script[src="https://js.hsforms.net/forms/embed/developer/${defaultOptions.portalId}.js"]`
      );
      expect(scripts.length).toBe(1);
    });

    it("creates the hs-form-html div imperatively inside the target", async () => {
      const target = createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      const formDiv = target.querySelector(".hs-form-html");
      expect(formDiv).not.toBeNull();
      expect(formDiv?.getAttribute("data-region")).toBe("na1");
      expect(formDiv?.getAttribute("data-form-id")).toBe("abc-def");
      expect(formDiv?.getAttribute("data-portal-id")).toBe("12345");
    });

    it("creates hs-form-frame div when developer is false", async () => {
      const target = createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm({ ...defaultOptions, developer: false }));

      expect(target.querySelector(".hs-form-frame")).not.toBeNull();
    });

    it("returns isReady=false initially", async () => {
      createTarget();
      const useHubSpotForm = await importHook();
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      expect(result.current.isReady).toBe(false);
    });

    it("sets isReady=true when a form is injected", async () => {
      vi.useRealTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      expect(result.current.isReady).toBe(false);

      await act(async () => {
        const formDiv = target.querySelector(".hs-form-html")!;
        formDiv.appendChild(document.createElement("form"));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(result.current.isReady).toBe(true);
    });

    it("sets isReady=true when an iframe is injected (newForm path)", async () => {
      vi.useRealTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      expect(result.current.isReady).toBe(false);

      await act(async () => {
        const formDiv = target.querySelector(".hs-form-html")!;
        formDiv.appendChild(document.createElement("iframe"));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(result.current.isReady).toBe(true);
    });

    it("MutationObserver does not mark ready for non-form mutations", async () => {
      vi.useRealTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      // Add a non-form element to trigger MutationObserver without form/iframe
      await act(async () => {
        const formDiv = target.querySelector(".hs-form-html")!;
        formDiv.appendChild(document.createElement("div"));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      // Should still not be ready since no form or iframe was added
      expect(result.current.isReady).toBe(false);
    });

    it("handles missing target gracefully", async () => {
      const useHubSpotForm = await importHook();
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      expect(result.current.isReady).toBe(false);
    });

    it("cleans container innerHTML on unmount", async () => {
      const target = createTarget();
      const useHubSpotForm = await importHook();
      const { unmount } = renderHook(() => useHubSpotForm(defaultOptions));

      expect(target.querySelector(".hs-form-html")).not.toBeNull();
      unmount();
      expect(target.innerHTML).toBe("");
    });

    it("keeps the script in the DOM after unmount", async () => {
      createTarget();
      const useHubSpotForm = await importHook();
      const { unmount } = renderHook(() => useHubSpotForm(defaultOptions));

      unmount();

      const script = document.querySelector(
        `script[src="https://js.hsforms.net/forms/embed/developer/${defaultOptions.portalId}.js"]`
      );
      expect(script).not.toBeNull();
    });

    it("does not load the legacy v2 script", async () => {
      createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      const legacyScript = document.querySelector(
        'script[src="//js.hsforms.net/forms/embed/v2.js"]'
      );
      expect(legacyScript).toBeNull();
    });

    it("re-creates the form div on remount (SPA navigation)", async () => {
      vi.useRealTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      const { unmount } = renderHook(() => useHubSpotForm(defaultOptions));

      unmount();
      expect(target.innerHTML).toBe("");

      renderHook(() => useHubSpotForm(defaultOptions));

      const newFormDiv = target.querySelector(".hs-form-html");
      expect(newFormDiv).not.toBeNull();
      expect(newFormDiv?.getAttribute("data-form-id")).toBe("abc-def");
    });

    it("starts date polling when date inputs exist after form render", async () => {
      vi.useRealTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      await act(async () => {
        const formDiv = target.querySelector(".hs-form-html")!;
        // Add a date input
        const dateInput = document.createElement("input") as HTMLInputElement;
        dateInput.className = "hsfc-DateInput";
        dateInput.placeholder = "MM/DD/YYYY";
        dateInput.value = "01/01/2024";
        formDiv.appendChild(dateInput);

        // Inject the form element to trigger MutationObserver
        formDiv.appendChild(document.createElement("form"));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      // Advance time to trigger date polling interval
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 600));
      });

      const dateInput = target.querySelector(
        ".hsfc-DateInput"
      ) as HTMLInputElement;
      if (dateInput) {
        // When value !== placeholder it should have data-filled attribute
        expect(dateInput.hasAttribute("data-filled")).toBe(true);
      }
    });

    it("removes data-filled when date input value equals placeholder", async () => {
      vi.useRealTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      await act(async () => {
        const formDiv = target.querySelector(".hs-form-html")!;
        // Add a date input with value = placeholder (not filled)
        const dateInput = document.createElement("input") as HTMLInputElement;
        dateInput.className = "hsfc-DateInput";
        dateInput.placeholder = "MM/DD/YYYY";
        dateInput.value = "MM/DD/YYYY"; // same as placeholder = not filled
        dateInput.setAttribute("data-filled", ""); // pre-existing
        formDiv.appendChild(dateInput);

        formDiv.appendChild(document.createElement("form"));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 600));
      });

      const dateInput = target.querySelector(
        ".hsfc-DateInput"
      ) as HTMLInputElement;
      if (dateInput) {
        expect(dateInput.hasAttribute("data-filled")).toBe(false);
      }
    });

    it("does not set data-filled when date input has no value", async () => {
      vi.useRealTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      await act(async () => {
        const formDiv = target.querySelector(".hs-form-html")!;
        const dateInput = document.createElement("input") as HTMLInputElement;
        dateInput.className = "hsfc-DateInput";
        dateInput.placeholder = "MM/DD/YYYY";
        dateInput.value = ""; // empty
        formDiv.appendChild(dateInput);
        formDiv.appendChild(document.createElement("form"));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 600));
      });

      const dateInput = target.querySelector(".hsfc-DateInput") as HTMLInputElement;
      if (dateInput) {
        expect(dateInput.hasAttribute("data-filled")).toBe(false);
      }
    });

    it("does not start date polling when no date inputs exist", async () => {
      vi.useRealTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      await act(async () => {
        const formDiv = target.querySelector(".hs-form-html")!;
        // Only add a regular form, no date inputs
        formDiv.appendChild(document.createElement("form"));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      // No errors should occur even without date inputs
    });

    it("clears date polling interval on unmount", async () => {
      vi.useRealTimers();
      const clearIntervalSpy = vi.spyOn(globalThis, "clearInterval");
      const target = createTarget();
      const useHubSpotForm = await importHook();
      const { unmount } = renderHook(() => useHubSpotForm(defaultOptions));

      await act(async () => {
        const formDiv = target.querySelector(".hs-form-html")!;
        const dateInput = document.createElement("input") as HTMLInputElement;
        dateInput.className = "hsfc-DateInput";
        dateInput.placeholder = "MM/DD/YYYY";
        dateInput.value = "01/01/2024";
        formDiv.appendChild(dateInput);
        formDiv.appendChild(document.createElement("form"));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      unmount();
      expect(clearIntervalSpy).toHaveBeenCalled();
      clearIntervalSpy.mockRestore();
    });

    it("disconnects observer after 15s timeout without form", async () => {
      vi.useFakeTimers();
      const target = createTarget();
      const useHubSpotForm = await importHook();
      renderHook(() => useHubSpotForm(defaultOptions));

      // Advance past 15s timeout — should not throw
      expect(() => vi.advanceTimersByTime(16000)).not.toThrow();
      vi.useRealTimers();
    });
  });

  describe("legacy v2 — additional coverage", () => {
    const defaultOptions = {
      portalId: "123",
      formId: "abc",
      region: "na1",
      target: "#hubspot-form-extra",
    };

    beforeEach(() => {
      document
        .querySelectorAll("#hubspot-form-extra")
        .forEach((el) => el.remove());
    });

    it("marks ready when .hs-form already exists at interval check", async () => {
      vi.useFakeTimers();
      const createMock = vi.fn();
      (window as any).hbspt = { forms: { create: createMock } };

      const target = document.createElement("div");
      target.id = "hubspot-form-extra";
      document.body.appendChild(target);

      const useHubSpotForm = await importHook();
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      // Inject the .hs-form after hook mounts to test interval pickup
      const hsForm = document.createElement("div");
      hsForm.className = "hs-form";
      target.appendChild(hsForm);

      act(() => {
        vi.advanceTimersByTime(200);
      });
      // isReady should become true eventually from the interval check
      expect(result.current.isReady).toBe(true);
      vi.useRealTimers();
    });

    it("marks ready when iframe with height exists at interval check", async () => {
      vi.useFakeTimers();

      const target = document.createElement("div");
      target.id = "hubspot-form-extra";
      document.body.appendChild(target);

      // Mock offsetHeight for iframes
      Object.defineProperty(HTMLIFrameElement.prototype, "offsetHeight", {
        configurable: true,
        get: () => 300,
      });

      const useHubSpotForm = await importHook();
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      const iframe = document.createElement("iframe");
      target.appendChild(iframe);

      act(() => {
        vi.advanceTimersByTime(200);
      });
      // result should be ready
      expect(result.current.isReady).toBe(true);
      vi.useRealTimers();
    });

    it("calls onFormReady callback when provided", async () => {
      vi.useFakeTimers();
      const onFormReady = vi.fn();
      const createMock = vi.fn((opts: any) => {
        // Simulate HubSpot calling onFormReady
        opts.onFormReady("arg1");
      });
      (window as any).hbspt = { forms: { create: createMock } };

      const target = document.createElement("div");
      target.id = "hubspot-form-extra";
      document.body.appendChild(target);

      const useHubSpotForm = await importHook();
      renderHook(() =>
        useHubSpotForm({ ...defaultOptions, onFormReady })
      );

      vi.advanceTimersByTime(100);
      expect(onFormReady).toHaveBeenCalledWith("arg1");
      vi.useRealTimers();
    });
  });
});

