import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/shared/lib/supabase/server";
import { validateSandboxInput } from "@/shared/lib/validation";
import {
  sandboxRunCode,
  sandboxTransformData,
} from "@/shared/lib/vercel-sandbox";

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user?.email?.endsWith("@nixtla.io")) {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
    });
  }

  const { searchParams } = new URL(request.url);
  const endpoint = searchParams.get("endpoint"); // "transform" or "run"

  const body = await request.json();

  const validationError = validateSandboxInput(endpoint, body);
  if (validationError) {
    return new Response(JSON.stringify({ error: validationError }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    let result: unknown;

    if (endpoint === "transform") {
      result = await sandboxTransformData(body.code, body.rawContent);
    } else {
      result = await sandboxRunCode(body.code, body.input);
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sandbox execution failed";
    return new Response(JSON.stringify({ error: message }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
}
