import { NextResponse } from "next/server";
import { createServiceClient } from "@/shared/lib/supabase/server";
import { requireAdmin, isAdminError } from "@/shared/lib/admin-auth";
import { validateTestKeyInput } from "@/shared/lib/validation";

const NIXTLA_API_URL = "https://api.nixtla.io";

/** Small sample payload for a forecast test call. */
const SAMPLE_FORECAST_BODY = {
  y: {
    "2023-01-01": 54.43, "2023-01-02": 54.21, "2023-01-03": 54.33,
    "2023-01-04": 58.00, "2023-01-05": 54.27, "2023-01-06": 56.54,
    "2023-01-07": 54.22, "2023-01-08": 54.16, "2023-01-09": 58.91,
    "2023-01-10": 56.74, "2023-01-11": 56.62, "2023-01-12": 56.92,
    "2023-01-13": 54.29, "2023-01-14": 54.19, "2023-01-15": 60.76,
    "2023-01-16": 54.23, "2023-01-17": 54.31, "2023-01-18": 54.42,
    "2023-01-19": 54.38, "2023-01-20": 54.37, "2023-01-21": 54.24,
    "2023-01-22": 54.15, "2023-01-23": 57.07, "2023-01-24": 54.38,
    "2023-01-25": 81.94, "2023-01-26": 156.45, "2023-01-27": 58.12,
    "2023-01-28": 54.28, "2023-01-29": 54.15, "2023-01-30": 54.34,
  },
  fh: 7,
  level: [90],
};

/**
 * Fetch key from DB, verify it's active, return the key value.
 */
async function resolveKey(keyId: unknown) {
  if (!keyId) {
    return { error: NextResponse.json({ error: "keyId is required" }, { status: 400 }) };
  }

  const client = createServiceClient();

  const { data: key, error: keyError } = await client
    .from("keys")
    .select("value, status")
    .eq("id", Number(keyId))
    .single() as { data: { value: string; status: string } | null; error: unknown };

  if (keyError || !key) {
    return { error: NextResponse.json({ error: "Key not found" }, { status: 404 }) };
  }

  if (key.status !== "active") {
    return {
      error: NextResponse.json(
        {
          status: 0,
          statusText: "Key Inactive",
          body: { error: "This key is inactive. Activate it first to test." },
          elapsed: 0,
        },
        { status: 422 }
      ),
    };
  }

  return { value: key.value };
}

/**
 * POST: Test an API key by its ID.
 *
 * Body: { keyId: string | number, mode?: "validate" | "forecast" }
 *
 * - "validate" (default): GET /validate_api_key
 * - "forecast": POST /forecast with a small sample payload
 *
 * The full key never touches the frontend.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const body = await request.json();
    const { keyId, mode = "validate" } = body;

    const validationError = validateTestKeyInput(keyId, mode);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const resolved = await resolveKey(keyId);
    if ("error" in resolved) return resolved.error;

    const startTime = Date.now();
    let res: Response;

    if (mode === "forecast") {
      res = await fetch(`${NIXTLA_API_URL}/forecast`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resolved.value}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(SAMPLE_FORECAST_BODY),
      });
    } else {
      res = await fetch(`${NIXTLA_API_URL}/validate_api_key`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${resolved.value}`,
          Accept: "application/json",
        },
      });
    }

    const elapsed = Date.now() - startTime;
    let responseBody: unknown;

    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      responseBody = await res.json();
    } else {
      responseBody = await res.text();
    }

    return NextResponse.json({
      status: res.status,
      statusText: res.statusText,
      body: responseBody,
      elapsed,
    });
  } catch (error) {
    console.error("Admin test key error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
