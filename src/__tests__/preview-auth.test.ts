import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createPreviewToken,
  verifyPreviewToken,
} from "@/shared/lib/preview-token";

const TEST_PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD!;

// ---------------------------------------------------------------------------
// preview token (HMAC utility)
// ---------------------------------------------------------------------------
describe("preview token", () => {
  const secret = "test-secret";

  it("creates a token in format timestamp.signature", () => {
    const token = createPreviewToken(secret);
    expect(token).toMatch(/^\d+\.[a-f0-9]+$/);
  });

  it("verifies a valid token", () => {
    const token = createPreviewToken(secret);
    expect(verifyPreviewToken(token, secret)).toBe(true);
  });

  it("rejects a token with wrong secret", () => {
    const token = createPreviewToken(secret);
    expect(verifyPreviewToken(token, "wrong-secret")).toBe(false);
  });

  it("rejects a tampered token", () => {
    const token = createPreviewToken(secret);
    const [ts, sig] = token.split(".");
    const tampered = `${ts}.${sig.slice(0, -1)}x`;
    expect(verifyPreviewToken(tampered, secret)).toBe(false);
  });

  it("rejects empty string", () => {
    expect(verifyPreviewToken("", secret)).toBe(false);
  });

  it("rejects malformed token without dot", () => {
    expect(verifyPreviewToken("notavalidtoken", secret)).toBe(false);
  });

  it("rejects expired token", () => {
    const oldTimestamp = Date.now() - 31 * 24 * 60 * 60 * 1000; // 31 days ago
    const token = createPreviewToken(secret, oldTimestamp);
    expect(verifyPreviewToken(token, secret, 30 * 24 * 60 * 60 * 1000)).toBe(
      false
    );
  });

  it("accepts token within maxAge", () => {
    const recentTimestamp = Date.now() - 1000; // 1 second ago
    const token = createPreviewToken(secret, recentTimestamp);
    expect(verifyPreviewToken(token, secret, 30 * 24 * 60 * 60 * 1000)).toBe(
      true
    );
  });
});

// ---------------------------------------------------------------------------
// verifyPreviewPassword (server action)
// ---------------------------------------------------------------------------

// Mock next/headers cookies
const mockSet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    set: (...args: any[]) => mockSet(...args),
  }),
}));

// Mock next/navigation redirect
const mockRedirect = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    mockRedirect(url);
    throw new Error("NEXT_REDIRECT");
  },
}));

import { verifyPreviewPassword } from "@/app/(website)/preview-auth/actions";

describe("verifyPreviewPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns error for incorrect password", async () => {
    const formData = new FormData();
    formData.set("password", "wrong-password");
    formData.set("redirect", "/dashboard");

    const result = await verifyPreviewPassword(formData);
    expect(result).toEqual({ error: "Incorrect password" });
    expect(mockSet).not.toHaveBeenCalled();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("sets HMAC-signed cookie and redirects for correct password", async () => {
    const formData = new FormData();
    formData.set("password", TEST_PREVIEW_PASSWORD);
    formData.set("redirect", "/dashboard");

    await expect(verifyPreviewPassword(formData)).rejects.toThrow(
      "NEXT_REDIRECT"
    );

    // Cookie value should be an HMAC token (timestamp.signature), not plaintext
    expect(mockSet).toHaveBeenCalledWith(
      "nixtla-preview-auth",
      expect.stringMatching(/^\d+\.[a-f0-9]+$/),
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      })
    );

    // Verify the token is actually valid
    const tokenValue = mockSet.mock.calls[0][1];
    expect(verifyPreviewToken(tokenValue, TEST_PREVIEW_PASSWORD)).toBe(true);

    expect(mockRedirect).toHaveBeenCalledWith("/dashboard");
  });

  it("redirects to /dashboard by default when no redirect param", async () => {
    const formData = new FormData();
    formData.set("password", TEST_PREVIEW_PASSWORD);

    await expect(verifyPreviewPassword(formData)).rejects.toThrow(
      "NEXT_REDIRECT"
    );

    expect(mockRedirect).toHaveBeenCalledWith("/dashboard");
  });

  it("redirects to custom path when redirect param is provided", async () => {
    const formData = new FormData();
    formData.set("password", TEST_PREVIEW_PASSWORD);
    formData.set("redirect", "/admin/api-keys");

    await expect(verifyPreviewPassword(formData)).rejects.toThrow(
      "NEXT_REDIRECT"
    );

    expect(mockRedirect).toHaveBeenCalledWith("/admin/api-keys");
  });

  it("returns error for empty password", async () => {
    const formData = new FormData();
    formData.set("password", "");
    formData.set("redirect", "/dashboard");

    const result = await verifyPreviewPassword(formData);
    expect(result).toEqual({ error: "Incorrect password" });
  });
});
