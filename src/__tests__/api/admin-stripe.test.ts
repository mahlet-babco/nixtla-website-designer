import { describe, it, expect, vi, beforeEach } from "vitest";

// ---------- mock state ----------
const mockFrom = vi.fn();
const mockClient = { from: mockFrom };

const mockGetAuthenticatedClient = vi.fn();

vi.mock("next/server", () => ({
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => ({
      data,
      status: init?.status ?? 200,
      json: async () => data,
    }),
  },
}));

vi.mock("@/shared/lib/supabase/server", () => ({
  getAuthenticatedClient: (...args: unknown[]) => mockGetAuthenticatedClient(...args),
  createServiceClient: () => mockClient,
}));

// Stripe mock
const mockCustomersRetrieve = vi.fn();
const mockCustomersList = vi.fn();
const mockCustomersDel = vi.fn();
const mockSubscriptionsList = vi.fn();
const mockSubscriptionsCancel = vi.fn();
const mockPaymentMethodsList = vi.fn();
const mockPaymentMethodsDetach = vi.fn();
const mockInvoicesList = vi.fn();

vi.mock("stripe", () => {
  return {
    default: class Stripe {
      customers = {
        retrieve: mockCustomersRetrieve,
        list: mockCustomersList,
        del: mockCustomersDel,
      };
      subscriptions = {
        list: mockSubscriptionsList,
        cancel: mockSubscriptionsCancel,
      };
      paymentMethods = {
        list: mockPaymentMethodsList,
        detach: mockPaymentMethodsDetach,
      };
      invoices = {
        list: mockInvoicesList,
      };
    },
  };
});

function mockAuth(email = "admin@nixtla.io") {
  mockGetAuthenticatedClient.mockResolvedValue({
    user: { id: "admin-1", email },
  });
}

const VALID_USER_ID = "12345";

function makeRequest(method: string, body?: unknown): Request {
  return new Request(`http://localhost/api/admin/users/${VALID_USER_ID}/stripe`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: "Bearer token" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function mockUserLookup(user: { email: string; details?: Record<string, unknown> } | null) {
  const single = vi.fn(() =>
    Promise.resolve(user ? { data: user, error: null } : { data: null, error: { code: "PGRST116" } })
  );
  const eq = vi.fn(() => ({ single }));
  const select = vi.fn(() => ({ eq }));
  mockFrom.mockImplementation((table: string) => {
    if (table === "logs") return { insert: vi.fn(() => Promise.resolve({ error: null })) };
    if (table === "users") return { select, update: vi.fn(() => ({ eq: vi.fn(() => Promise.resolve({ error: null })) })) };
    return { select };
  });
}

describe("Admin Stripe API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    // Set Stripe env var
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_fake");
  });

  describe("GET", () => {
    it("returns 403 for non-admin users", async () => {
      mockAuth("user@gmail.com");
      mockUserLookup({ email: "user@test.com" });

      const { GET } = await import("@/app/api/admin/users/[id]/stripe/route");
      const res = await GET(makeRequest("GET"), { params: Promise.resolve({ id: VALID_USER_ID }) });
      expect(res.status).toBe(403);
    });

    it("returns 503 when Stripe is not configured", async () => {
      vi.stubEnv("STRIPE_SECRET_KEY", "");
      mockAuth();
      mockUserLookup({ email: "user@test.com" });

      const { GET } = await import("@/app/api/admin/users/[id]/stripe/route");
      const res = await GET(makeRequest("GET"), { params: Promise.resolve({ id: VALID_USER_ID }) });
      expect(res.status).toBe(503);
    });

    it("returns customer data when found by email", async () => {
      mockAuth();
      mockUserLookup({ email: "user@test.com" });
      mockCustomersList.mockResolvedValue({ data: [{ id: "cus_123", deleted: false }] });
      mockSubscriptionsList.mockResolvedValue({ data: [] });
      mockPaymentMethodsList.mockResolvedValue({ data: [] });
      mockInvoicesList.mockResolvedValue({ data: [] });

      const { GET } = await import("@/app/api/admin/users/[id]/stripe/route");
      const res = await GET(makeRequest("GET"), { params: Promise.resolve({ id: VALID_USER_ID }) });
      expect(res.status).toBe(200);
      expect((res as any).data.customer).toEqual({ id: "cus_123", deleted: false });
    });

    it("returns null customer when not found", async () => {
      mockAuth();
      mockUserLookup({ email: "user@test.com" });
      mockCustomersList.mockResolvedValue({ data: [] });

      const { GET } = await import("@/app/api/admin/users/[id]/stripe/route");
      const res = await GET(makeRequest("GET"), { params: Promise.resolve({ id: VALID_USER_ID }) });
      expect(res.status).toBe(200);
      expect((res as any).data.customer).toBeNull();
    });
  });

  describe("DELETE", () => {
    it("returns 400 without confirmation body", async () => {
      mockAuth();

      const { DELETE } = await import("@/app/api/admin/users/[id]/stripe/route");
      const res = await DELETE(makeRequest("DELETE"), { params: Promise.resolve({ id: VALID_USER_ID }) });
      expect(res.status).toBe(400);
      expect((res as any).data.error).toBe('Confirmation required: body must contain { confirm: "delete" }');
    });

    it("returns 400 with wrong confirmation value", async () => {
      mockAuth();

      const { DELETE } = await import("@/app/api/admin/users/[id]/stripe/route");
      const res = await DELETE(
        makeRequest("DELETE", { confirm: "yes" }),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(400);
      expect((res as any).data.error).toBe('Confirmation required: body must contain { confirm: "delete" }');
    });

    it("returns 403 for non-admin users", async () => {
      mockAuth("user@gmail.com");

      const { DELETE } = await import("@/app/api/admin/users/[id]/stripe/route");
      const res = await DELETE(
        makeRequest("DELETE", { confirm: "delete" }),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(403);
    });

    it("returns 404 when no Stripe customer found", async () => {
      mockAuth();
      mockUserLookup({ email: "user@test.com" });
      mockCustomersList.mockResolvedValue({ data: [] });

      const { DELETE } = await import("@/app/api/admin/users/[id]/stripe/route");
      const res = await DELETE(
        makeRequest("DELETE", { confirm: "delete" }),
        { params: Promise.resolve({ id: VALID_USER_ID }) }
      );
      expect(res.status).toBe(404);
    });
  });
});
