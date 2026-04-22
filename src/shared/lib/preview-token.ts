import { createHmac } from "crypto";

const DEFAULT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hmacSign(timestamp: number, secret: string): string {
  return createHmac("sha256", secret)
    .update(String(timestamp))
    .digest("hex");
}

export function createPreviewToken(
  secret: string,
  timestamp?: number
): string {
  const ts = timestamp ?? Date.now();
  const signature = hmacSign(ts, secret);
  return `${ts}.${signature}`;
}

export function verifyPreviewToken(
  token: string,
  secret: string,
  maxAgeMs: number = DEFAULT_MAX_AGE_MS
): boolean {
  if (!token || !token.includes(".")) return false;

  const dotIndex = token.indexOf(".");
  const timestampStr = token.substring(0, dotIndex);
  const signature = token.substring(dotIndex + 1);

  const timestamp = parseInt(timestampStr, 10);
  if (isNaN(timestamp)) return false;

  // Check expiration
  if (Date.now() - timestamp > maxAgeMs) return false;

  // Verify signature using constant-time comparison
  const expected = hmacSign(timestamp, secret);
  if (expected.length !== signature.length) return false;

  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) {
    mismatch |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return mismatch === 0;
}
