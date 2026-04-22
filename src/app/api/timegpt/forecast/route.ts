import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/shared/lib/supabase/server";
import { validateTimegptForecastInput } from "@/shared/lib/validation";

const NIXTLA_API_URL = "https://api.nixtla.io";
const NIXTLA_DOMAIN = "@nixtla.io";

interface ForecastRequest {
  apiKey: string;
  series: {
    y: number[];
    sizes: number[];
    X?: number[][];
    X_future?: number[][];
  };
  freq: string;
  h: number;
  model: string;
  level?: number[];
  finetune_steps?: number;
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
  let body: ForecastRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { apiKey, series, freq, h, model, level, finetune_steps } = body;

  const validationError = validateTimegptForecastInput({
    apiKey,
    series,
    freq,
    h,
    model,
    level,
    finetune_steps,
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
  };

  if (level && level.length > 0) {
    nixtlaBody.level = level;
  }

  if (finetune_steps !== undefined && finetune_steps > 0) {
    nixtlaBody.finetune_steps = finetune_steps;
  }

  let nixtlaResponse: Response;
  try {
    nixtlaResponse = await fetch(`${NIXTLA_API_URL}/v2/forecast`, {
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
