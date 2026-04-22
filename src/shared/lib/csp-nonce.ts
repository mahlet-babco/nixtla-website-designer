import { cache } from "react";
import { headers } from "next/headers";

/**
 * Returns the CSP nonce for the current request.
 * Uses React's cache() to ensure the same nonce is used across the request.
 *
 * The nonce is injected by middleware into the x-nonce request header.
 * Use this in Server Components to pass to <Script nonce={nonce} /> and
 * any inline <script> tags so they are allowed by the nonce-based CSP.
 *
 * TODO: To fully enable nonce-based CSP:
 * 1. Add nonce generation to middleware.ts (generate a random base64 nonce per request,
 *    set it on the x-nonce request header and the Content-Security-Policy response header).
 * 2. Move the static CSP from next.config.mjs headers() into middleware so it can be
 *    dynamic (static headers cannot include a per-request nonce).
 * 3. Use this function in src/app/layout.tsx:
 *    const nonce = await getCspNonce();
 *    <Script nonce={nonce} ... />
 */
/* istanbul ignore next -- Next.js server-only API (cache + headers) cannot be unit tested */
export const getCspNonce = cache(async () => {
  const headersList = await headers();
  return headersList.get("x-nonce") ?? "";
});
