import { NextRequest, NextResponse } from "next/server";

const DEFAULT_REDIRECT_URL = "/book-a-free-trial";

export function GET(request: NextRequest) {
  const targetBase =
    process.env.FREE_TRIAL_REDIRECT_URL || DEFAULT_REDIRECT_URL;

  const searchParams = request.nextUrl.searchParams.toString();
  const target = searchParams ? `${targetBase}?${searchParams}` : targetBase;

  return new NextResponse(null, {
    status: 307,
    headers: {
      Location: target,
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
