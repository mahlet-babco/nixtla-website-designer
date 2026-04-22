"use server";

import { timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createPreviewToken } from "@/shared/lib/preview-token";

if (!process.env.PREVIEW_PASSWORD) {
  throw new Error(
    "[preview-auth] PREVIEW_PASSWORD environment variable is required. " +
      "Set it in .env.local (dev) or Vercel environment variables (production)."
  );
}
const PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD;

export async function verifyPreviewPassword(formData: FormData) {
  const password = formData.get("password") as string;
  const rawRedirect = (formData.get("redirect") as string) || "/dashboard";
  // Prevent open redirect: only allow relative paths (no protocol-relative //foo or absolute https://)
  const redirectTo = rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/dashboard";

  const passwordBuffer = Buffer.from(password);
  const expectedBuffer = Buffer.from(PREVIEW_PASSWORD);
  const passwordsMatch = passwordBuffer.length === expectedBuffer.length &&
    timingSafeEqual(passwordBuffer, expectedBuffer);
  if (!passwordsMatch) {
    return { error: "Incorrect password" };
  }

  const token = createPreviewToken(PREVIEW_PASSWORD);

  (await cookies()).set("nixtla-preview-auth", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    path: "/",
  });

  redirect(redirectTo);
}
