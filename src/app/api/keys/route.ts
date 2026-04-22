import { NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/shared/lib/supabase/server";
import { getUserIdByEmail } from "@/shared/lib/supabase/queries";
import {
  validateKeyLimits,
  validateUserKeyCreateInput,
} from "@/shared/lib/validation";

function generateApiKey(): string {
  const bytes = new Uint8Array(40);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `nixak-${hex}`;
}

export async function POST(request: Request) {
  try {
    // --- Authentication (returns client targeting current project) ---
    const auth = await getAuthenticatedClient(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { user: authUser, client } = auth;

    const body = await request.json();
    const { teamId, name, rateLimitMonth, rateLimitMinute } = body;

    const validationError = validateUserKeyCreateInput(teamId, name);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    // --- Authorization: verify user belongs to the team ---
    const userId = await getUserIdByEmail(client, authUser.email!);
    if (!userId) {
      return NextResponse.json({ error: "User not found" }, { status: 403 });
    }

    const { data: membership, error: membershipError } = await client
      .from("users_teams")
      .select("user")
      .eq("user", userId)
      .eq("team", teamId)
      .single();

    if (membershipError || !membership) {
      return NextResponse.json(
        { error: "You do not have access to this team" },
        { status: 403 }
      );
    }

    // --- Fetch team limits ---
    const { data: team, error: teamError } = (await client
      .from("teams")
      .select("rate_limit_month, rate_limit_minute")
      .eq("id", teamId)
      .single()) as {
      data: { rate_limit_month: number; rate_limit_minute: number } | null;
      error: unknown;
    };

    if (teamError || !team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // --- Validate and clamp per-key limits ---
    // Effective team minute is capped by team month
    const effectiveTeamMinute = Math.min(
      team.rate_limit_minute,
      team.rate_limit_month
    );

    const limitsResult = validateKeyLimits(
      rateLimitMonth,
      rateLimitMinute,
      team.rate_limit_month,
      effectiveTeamMinute
    );

    if (typeof limitsResult === "string") {
      return NextResponse.json({ error: limitsResult }, { status: 400 });
    }

    // Generate API key: nixak- prefix + 80 random hex chars
    const value = generateApiKey();

    const { data, error } = (await client
      .from("keys")
      .insert({
        value,
        name: name.trim(),
        team: teamId,
        status: "active",
        rate_limit_month: limitsResult.rateLimitMonth,
        rate_limit_minute: limitsResult.rateLimitMinute,
      } as never)
      .select("id, name, value, status, rate_limit_month, rate_limit_minute")
      .single()) as {
      data: {
        id: string;
        name: string | null;
        value: string;
        status: string;
        rate_limit_month: number;
        rate_limit_minute: number;
      } | null;
      error: unknown;
    };

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: "Failed to create key" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      id: data.id,
      name: data.name,
      value: data.value,
      status: data.status,
      rate_limit_month: data.rate_limit_month,
      rate_limit_minute: data.rate_limit_minute,
    });
  } catch (error) {
    console.error("Key creation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
