import { NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/shared/lib/supabase/server";
import { getUserIdByEmail } from "@/shared/lib/supabase/queries";
import {
  validateKeyLimits,
  validateNumericId,
  validateUserKeyUpdateInput,
} from "@/shared/lib/validation";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const idError = validateNumericId(id, "key ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }

    // --- Authentication (returns client targeting current project) ---
    const auth = await getAuthenticatedClient(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { user: authUser, client } = auth;

    // --- Fetch the key to find its team ---
    const { data: key, error: keyError } = (await client
      .from("keys")
      .select("id, team")
      .eq("id", id)
      .single()) as {
      data: { id: string; team: string } | null;
      error: unknown;
    };

    if (keyError || !key) {
      return NextResponse.json({ error: "Key not found" }, { status: 404 });
    }

    // --- Authorization: verify user belongs to the key's team ---
    const userId = await getUserIdByEmail(client, authUser.email!);
    if (!userId) {
      return NextResponse.json({ error: "User not found" }, { status: 403 });
    }

    const { data: membership, error: membershipError } = await client
      .from("users_teams")
      .select("user")
      .eq("user", userId)
      .eq("team", key.team)
      .single();

    if (membershipError || !membership) {
      return NextResponse.json(
        { error: "You do not have access to this key" },
        { status: 403 }
      );
    }

    // --- Deactivate the key ---
    const { data: updated, error } = (await client
      .from("keys")
      .update({ status: "inactive" } as never)
      .eq("id", id)
      .select("id")
      .single()) as { data: { id: string } | null; error: unknown };

    if (error) throw error;

    if (!updated) {
      return NextResponse.json({ error: "Key not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Key deactivation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const idError = validateNumericId(id, "key ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }

    // --- Authentication ---
    const auth = await getAuthenticatedClient(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { user: authUser, client } = auth;

    const body = await request.json();
    const { name, rateLimitMonth, rateLimitMinute } = body;

    const updateValidationError = validateUserKeyUpdateInput(
      name,
      rateLimitMonth,
      rateLimitMinute
    );
    if (updateValidationError) {
      return NextResponse.json(
        { error: updateValidationError },
        { status: 400 }
      );
    }

    // --- Fetch the key to find its team and current limits ---
    const { data: key, error: keyError } = (await client
      .from("keys")
      .select("id, team, rate_limit_month, rate_limit_minute")
      .eq("id", id)
      .single()) as {
      data: {
        id: string;
        team: string;
        rate_limit_month: number;
        rate_limit_minute: number;
      } | null;
      error: unknown;
    };

    if (keyError || !key) {
      return NextResponse.json({ error: "Key not found" }, { status: 404 });
    }

    // --- Authorization: verify user belongs to the key's team ---
    const userId = await getUserIdByEmail(client, authUser.email!);
    if (!userId) {
      return NextResponse.json({ error: "User not found" }, { status: 403 });
    }

    const { data: membership, error: membershipError } = await client
      .from("users_teams")
      .select("user")
      .eq("user", userId)
      .eq("team", key.team)
      .single();

    if (membershipError || !membership) {
      return NextResponse.json(
        { error: "You do not have access to this key" },
        { status: 403 }
      );
    }

    // --- Build update object ---
    const updateFields: Record<string, unknown> = {};

    // Validate name if provided
    if (name !== undefined) {
      /* istanbul ignore next -- validator already rejects non-string/empty names */
      if (typeof name !== "string" || !name.trim()) {
        return NextResponse.json(
          { error: "name must be a non-empty string" },
          { status: 400 }
        );
      }
      updateFields.name = name.trim();
    }

    // Validate and clamp limits if provided
    if (rateLimitMonth !== undefined || rateLimitMinute !== undefined) {
      // Fetch team limits
      const { data: team, error: teamError } = (await client
        .from("teams")
        .select("rate_limit_month, rate_limit_minute")
        .eq("id", key.team)
        .single()) as {
        data: { rate_limit_month: number; rate_limit_minute: number } | null;
        error: unknown;
      };

      if (teamError || !team) {
        return NextResponse.json({ error: "Team not found" }, { status: 404 });
      }

      // Effective team minute is capped by team month
      const effectiveTeamMinute = Math.min(
        team.rate_limit_minute,
        team.rate_limit_month
      );

      const limitsResult = validateKeyLimits(
        rateLimitMonth ?? key.rate_limit_month,
        rateLimitMinute ?? key.rate_limit_minute,
        team.rate_limit_month,
        effectiveTeamMinute
      );

      if (typeof limitsResult === "string") {
        return NextResponse.json({ error: limitsResult }, { status: 400 });
      }

      updateFields.rate_limit_month = limitsResult.rateLimitMonth;
      updateFields.rate_limit_minute = limitsResult.rateLimitMinute;
    }

    // Check there's something to update
    /* istanbul ignore next -- validator already catches empty update bodies */
    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    // --- Perform update ---
    const { data: updated, error } = (await client
      .from("keys")
      .update(updateFields as never)
      .eq("id", id)
      .select("id, name, rate_limit_month, rate_limit_minute")
      .single()) as {
      data: {
        id: string;
        name: string;
        rate_limit_month: number;
        rate_limit_minute: number;
      } | null;
      error: unknown;
    };

    if (error) throw error;

    if (!updated) {
      return NextResponse.json({ error: "Key not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      rate_limit_month: updated.rate_limit_month,
      rate_limit_minute: updated.rate_limit_minute,
    });
  } catch (error) {
    console.error("Key update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
