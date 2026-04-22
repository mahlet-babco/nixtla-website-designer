import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock next/server before importing the route
vi.mock("next/server", () => ({
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => ({
      data,
      status: init?.status ?? 200,
      json: async () => data,
    }),
  },
}));

describe("GET /api/status", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns upstream status data on success", async () => {
    const mockData = {
      status: { indicator: "none", description: "All Systems Operational" },
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockData),
        })
      )
    );

    const { GET } = await import("@/app/api/status/route.js");
    const response = await GET();
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.status.indicator).toBe("none");
    expect(data.status.description).toBe("All Systems Operational");
  });

  it("returns fallback on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 500,
        })
      )
    );

    // Need to re-import after resetting mocks to get fresh module
    vi.resetModules();
    vi.mock("next/server", () => ({
      NextResponse: {
        json: (data: unknown, init?: { status?: number }) => ({
          data,
          status: init?.status ?? 200,
          json: async () => data,
        }),
      },
    }));

    const { GET } = await import("@/app/api/status/route.js");
    const response = await GET();
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.status.indicator).toBe("major");
    expect(data.status.description).toBe("Status Unavailable");
  });

  it("returns fallback on network error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("Network error")))
    );

    vi.resetModules();
    vi.mock("next/server", () => ({
      NextResponse: {
        json: (data: unknown, init?: { status?: number }) => ({
          data,
          status: init?.status ?? 200,
          json: async () => data,
        }),
      },
    }));

    const { GET } = await import("@/app/api/status/route.js");
    const response = await GET();
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.status.indicator).toBe("major");
    expect(data.status.description).toBe("Status Unavailable");
  });

  it("fetches from correct URL", async () => {
    const fetchSpy = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ status: { indicator: "none" } }),
      })
    );
    vi.stubGlobal("fetch", fetchSpy);

    vi.resetModules();
    vi.mock("next/server", () => ({
      NextResponse: {
        json: (data: unknown, init?: { status?: number }) => ({
          data,
          status: init?.status ?? 200,
          json: async () => data,
        }),
      },
    }));

    const { GET } = await import("@/app/api/status/route.js");
    await GET();

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://status.nixtla.io/api/v2/status.json",
      expect.objectContaining({ next: { revalidate: 3600 } })
    );
  });
});
