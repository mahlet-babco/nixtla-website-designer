import { NextResponse, type NextRequest } from "next/server";
import {
  adminApiLimiter,
  keysApiLimiter,
  logsApiLimiter,
  onboardLimiter,
  previewAuthLimiter,
} from "@/shared/lib/rate-limit";
import { verifyPreviewToken } from "@/shared/lib/preview-token";

const PREVIEW_ROUTES = ["/documentation"];
const PREVIEW_COOKIE = "nixtla-preview-auth";
if (!process.env.PREVIEW_PASSWORD) {
  throw new Error(
    "[proxy] PREVIEW_PASSWORD environment variable is required. " +
      "Set it in .env.local (dev) or Vercel environment variables (production)."
  );
}
const PREVIEW_PASSWORD = process.env.PREVIEW_PASSWORD;

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function checkRateLimit(request: NextRequest): NextResponse | null {
  const pathname = request.nextUrl.pathname;
  const ip = getClientIp(request);

  let result;

  if (pathname.startsWith("/api/admin")) {
    result = adminApiLimiter.check(ip);
  } else if (pathname.startsWith("/api/keys")) {
    result = keysApiLimiter.check(ip);
  } else if (pathname.startsWith("/api/user/onboard")) {
    result = onboardLimiter.check(ip);
  } else if (
    pathname === "/preview-auth" ||
    pathname.startsWith("/preview-auth")
  ) {
    result = previewAuthLimiter.check(ip);
  } else if (pathname === "/api/logs") {
    result = logsApiLimiter.check(ip);
  } else {
    return null;
  }

  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: {
          "Retry-After": String(result.retryAfter),
        },
      }
    );
  }

  return null;
}

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();

  // Rate limit check (must happen before other logic)
  const rateLimitResponse = checkRateLimit(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  // Admin API auth gate: require Authorization Bearer header
  if (url.pathname.startsWith("/api/admin")) {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  // Preview auth gate for protected routes
  const needsPreview = PREVIEW_ROUTES.some((r) => url.pathname.startsWith(r));
  if (needsPreview) {
    const cookie = request.cookies.get(PREVIEW_COOKIE);
    if (!cookie?.value || !verifyPreviewToken(cookie.value, PREVIEW_PASSWORD)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/preview-auth";
      redirectUrl.searchParams.set("redirect", url.pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  // Redirect blog URLs with underscores to hyphens
  if (url.pathname.startsWith("/blog") && url.pathname.includes("_")) {
    url.pathname = url.pathname.replace(/_/g, "-");
    return NextResponse.redirect(url, 301);
  }

  // Create response and add pathname header
  const response = NextResponse.next();
  response.headers.set("x-pathname", url.pathname);
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - monitoring (Sentry tunnel)
     */
    "/((?!_next/static|_next/image|favicon.ico|monitoring).*)",
  ],
};
