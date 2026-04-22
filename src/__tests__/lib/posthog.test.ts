import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockInit = vi.fn();
const mockRegister = vi.fn();
const mockCapture = vi.fn();
const mockIdentify = vi.fn();
const mockReset = vi.fn();

vi.mock("posthog-js", () => ({
  default: {
    init: mockInit,
    register: mockRegister,
    capture: mockCapture,
    identify: mockIdentify,
    reset: mockReset,
  },
}));

describe("PostHog singleton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("getPostHog returns null before initPostHog is called", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test123");
    const { getPostHog } = await import("@/shared/lib/posthog");
    expect(getPostHog()).toBeNull();
    expect(mockInit).not.toHaveBeenCalled();
  });

  it("getPostHog returns null on server (no window)", async () => {
    const originalWindow = globalThis.window;
    // @ts-expect-error - simulating SSR
    delete globalThis.window;
    const { getPostHog, initPostHog } = await import("@/shared/lib/posthog");
    initPostHog();
    expect(getPostHog()).toBeNull();
    globalThis.window = originalWindow;
  });

  it("initPostHog does nothing when key is not set", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    const { initPostHog, getPostHog } = await import("@/shared/lib/posthog");
    initPostHog();
    expect(getPostHog()).toBeNull();
    expect(mockInit).not.toHaveBeenCalled();
  });

  it("initializes posthog with correct config after initPostHog()", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test123");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://d.nixtla.io");
    Object.defineProperty(window, "location", {
      value: { hostname: "localhost" },
      writable: true,
    });

    const { initPostHog, getPostHog } = await import("@/shared/lib/posthog");
    initPostHog();
    const result = getPostHog();

    expect(result).not.toBeNull();
    expect(mockInit).toHaveBeenCalledWith(
      "phc_test123",
      expect.objectContaining({
        api_host: "https://d.nixtla.io",
        ui_host: "https://us.posthog.com",
        capture_pageview: false,
        capture_pageleave: true,
        autocapture: true,
        persistence: "localStorage+cookie",
        disable_session_recording: true,
      })
    );
    expect(mockRegister).toHaveBeenCalledWith({
      environment: "development",
    });
  });

  it("detects production for nixtla.io hostname", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test123");
    Object.defineProperty(window, "location", {
      value: { hostname: "www.nixtla.io" },
      writable: true,
    });

    const { initPostHog } = await import("@/shared/lib/posthog");
    initPostHog();

    expect(mockRegister).toHaveBeenCalledWith({ environment: "production" });
    expect(mockInit).toHaveBeenCalledWith(
      "phc_test123",
      expect.objectContaining({ disable_session_recording: false })
    );
  });

  it("detects production for bare nixtla.io (no subdomain)", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test123");
    Object.defineProperty(window, "location", {
      value: { hostname: "nixtla.io" },
      writable: true,
    });

    const { initPostHog } = await import("@/shared/lib/posthog");
    initPostHog();

    expect(mockRegister).toHaveBeenCalledWith({ environment: "production" });
  });

  it("rejects spoofed hostname like evilnixtla.io", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test123");
    Object.defineProperty(window, "location", {
      value: { hostname: "evilnixtla.io" },
      writable: true,
    });

    const { initPostHog } = await import("@/shared/lib/posthog");
    initPostHog();

    expect(mockRegister).toHaveBeenCalledWith({ environment: "development" });
  });

  it("only initializes once (singleton)", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test123");
    Object.defineProperty(window, "location", {
      value: { hostname: "localhost" },
      writable: true,
    });

    const { initPostHog } = await import("@/shared/lib/posthog");
    initPostHog();
    initPostHog();
    initPostHog();

    expect(mockInit).toHaveBeenCalledTimes(1);
  });
});
