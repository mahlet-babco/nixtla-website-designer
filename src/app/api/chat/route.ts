import { NextRequest } from "next/server";
import { streamText, stepCountIs, convertToModelMessages, type UIMessage } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { getAuthenticatedUser, createServiceClient } from "@/shared/lib/supabase/server";
import { validateChatInput } from "@/shared/lib/validation";
import { buildTools } from "./tools";
import { trimToolResults } from "./utils";

export { trimToolResults } from "./utils";

const NIXTLA_DOMAIN = "@nixtla.io";

interface FileData {
  dates: string[];
  values: number[];
  freq: string;
  filename?: string;
}

interface FilePreview {
  filename: string;
  freq: string;
  totalRows: number;
  columns: string[];
  sampleRows: string;
}

interface RequestBody {
  messages: UIMessage[];
  apiKeyId: string;
  fileData?: FileData;
  rawFileContent?: string;
  filePreview?: FilePreview;
  webSearchEnabled: boolean;
}

// ── System prompt ─────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a time series forecasting expert assistant powered by TimeGPT.

When a user uploads data:
1. Use analyze_data to understand it (or analyze the filePreview if available)
2. If the file has multiple columns or complex format, use transform_data to generate a JavaScript function that extracts the correct date and value columns
3. Choose the right forecast model and call generate_forecast
4. Explain results clearly

Token efficiency: You will receive a filePreview with sample rows. Use this to understand the file structure and write transformation code if needed. The full data is available to tools directly.

Model selection:
- timegpt-1: standard forecasts (horizon ≤ 1 seasonal cycle)
- timegpt-1-long-horizon: long-horizon (horizon > 1 seasonal cycle)

Data frequency: H=hourly, D=daily, W=weekly, M=monthly, Y=yearly

Use run_code for any computation or analysis that would benefit from code execution.
If web search is enabled, search for relevant exogenous variables.`;

// ── POST handler ──────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  // ── Auth guard ──────────────────────────────────────────────────────────
  const user = await getAuthenticatedUser(request);

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!user.email?.endsWith(NIXTLA_DOMAIN)) {
    return new Response(
      JSON.stringify({ error: "Forbidden: Internal tool for @nixtla.io users only" }),
      { status: 403, headers: { "Content-Type": "application/json" } }
    );
  }

  // ── Parse body ──────────────────────────────────────────────────────────
  let body: RequestBody;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { messages, apiKeyId, fileData, rawFileContent, filePreview, webSearchEnabled } = body;

  // ── Validate input ──────────────────────────────────────────────────────
  const validationError = validateChatInput(messages, apiKeyId, rawFileContent, fileData);
  if (validationError) {
    return new Response(JSON.stringify({ error: validationError }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const service = createServiceClient();

  const { data: userRecord, error: userErr } = await service
    .from("users")
    .select("id")
    .eq("email", user.email!)
    .single();

  if (userErr || !userRecord) {
    return new Response(JSON.stringify({ error: "User record not found." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { data: teamLink, error: teamErr } = await service
    .from("users_teams")
    .select("team")
    .eq("user", (userRecord as { id: number }).id)
    .limit(1)
    .single();

  if (teamErr || !teamLink) {
    return new Response(JSON.stringify({ error: "Team not found for user." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { data: keyRecord, error: keyErr } = await service
    .from("keys")
    .select("value")
    .eq("id", Number(apiKeyId))
    .eq("team", (teamLink as { team: number }).team)
    .single();

  if (keyErr || !(keyRecord as { value: string } | null)?.value) {
    return new Response(
      JSON.stringify({ error: "API key not found or does not belong to your account." }),
      { status: 403, headers: { "Content-Type": "application/json" } }
    );
  }

  const apiKey = (keyRecord as { value: string }).value;

  // Mutable transformed data — shared between tools in the same request
  const transformedDataRef = { current: null as { dates: string[]; values: number[]; freq: string; filename?: string } | null };

  // ── Build dynamic system prompt ─────────────────────────────────────────
  // Cap sampleRows to 2 000 chars so the system prompt stays small.
  const sampleRowsSnippet = filePreview?.sampleRows?.slice(0, 2000) ?? "";
  const fileContext = filePreview
    ? `\n\n## Attached File\nFilename: "${filePreview.filename}"\nFrequency: ${filePreview.freq}\nTotal rows: ${filePreview.totalRows}\nColumns: ${filePreview.columns.join(", ")}\n\nSample rows (first ~2 000 chars):\n${sampleRowsSnippet}\n\nThe user has uploaded this time series file. Use the available tools to analyze, transform, or forecast it.`
    : "";
  const dynamicSystem = SYSTEM_PROMPT + fileContext;

  // ── Build and stream ────────────────────────────────────────────────────
  const modelMessages = await convertToModelMessages(messages);
  // Strip large arrays from previous forecast results to stay within token limits.
  const trimmedMessages = trimToolResults(modelMessages as unknown[]) as typeof modelMessages;

  const result = streamText({
    model: anthropic("claude-sonnet-4-6"),
    system: dynamicSystem,
    messages: trimmedMessages,
    stopWhen: stepCountIs(5),
    tools: buildTools({
      apiKey,
      fileData,
      rawFileContent,
      webSearchEnabled,
      transformedDataRef,
    }),
  });

  return result.toUIMessageStreamResponse();
}
