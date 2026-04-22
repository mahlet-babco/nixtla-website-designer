import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/shared/lib/supabase/server";
import { validateTimegptCrossValidationInput } from "@/shared/lib/validation";

const NIXTLA_API_URL = "https://api.nixtla.io";
const NIXTLA_DOMAIN = "@nixtla.io";

interface CrossValidationRequest {
  apiKey: string;
  series: {
    y: number[];
    sizes: number[];
  };
  freq: string;
  h: number;
  model: string;
  n_windows: number;
  level?: number[];
}

export async function POST(request: NextRequest) {
  // ── Auth guard ────────────────────────────────────────────────────────────
  const user = await getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user.email?.endsWith(NIXTLA_DOMAIN)) {
    return NextResponse.json(
      { error: "Forbidden: Internal tool for @nixtla.io users only" },
      { status: 403 }
    );
  }

  // ── Parse body ────────────────────────────────────────────────────────────
  let body: CrossValidationRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { apiKey, series, freq, h, model, n_windows, level } = body;

  const validationError = validateTimegptCrossValidationInput({
    apiKey,
    series,
    freq,
    h,
    model,
    n_windows,
    level,
  });
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  // ── Proxy to Nixtla API ───────────────────────────────────────────────────
  const nixtlaBody: Record<string, unknown> = {
    series,
    freq,
    h,
    model,
    n_windows,
  };

  if (level && level.length > 0) {
    nixtlaBody.level = level;
  }

  let nixtlaResponse: Response;
  try {
    nixtlaResponse = await fetch(`${NIXTLA_API_URL}/v2/cross_validation`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(nixtlaBody),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach Nixtla API";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  if (!nixtlaResponse.ok) {
    const errorData = await nixtlaResponse.json().catch(() => ({}));
    const errorMsg =
      (errorData as Record<string, string>).detail ||
      (errorData as Record<string, string>).message ||
      `Nixtla API error: ${nixtlaResponse.status}`;
    return NextResponse.json(
      { error: errorMsg },
      { status: nixtlaResponse.status }
    );
  }

  const result = await nixtlaResponse.json();
  return NextResponse.json(result);
}
