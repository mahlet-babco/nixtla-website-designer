import "@testing-library/jest-dom";

// Required env vars for module-level validation (proxy.ts, preview-auth/actions.ts)
process.env.PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD || "test-preview-password";

// Polyfill ResizeObserver for jsdom (used by Button's ScrambleText width-lock)
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Polyfill window.matchMedia for jsdom (used by use-mobile hook, SidebarProvider, etc.)
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
