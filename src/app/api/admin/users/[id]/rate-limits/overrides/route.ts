import { NextResponse } from "next/server";
import { validateOverrideInput, validateNumericId, validateUUID } from "@/shared/lib/validation";
import { requireAdmin, isAdminError } from "@/shared/lib/admin-auth";

// GET: Fetch active (non-applied) overrides for a user's team
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const { id: userId } = await params;
    const idError = validateNumericId(userId, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }

    const { client } = auth;

    const { data: userTeam } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userId)
      .limit(1)
      .single();

    if (!userTeam) {
      return NextResponse.json({ overrides: [] });
    }

    const { data: overrides } = await client
      .from("rate_limit_overrides")
      .select("id, temporary_limit, revert_limit, expires_at")
      .eq("team_id", userTeam.team)
      .eq("applied", false)
      .order("expires_at", { ascending: true });

    return NextResponse.json({ overrides: overrides || [] });
  } catch (error) {
    console.error("Fetch overrides error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST: Create a new override (and immediately apply the temporary limit)
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const { id: userId } = await params;
    const idError = validateNumericId(userId, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }

    const body = await request.json();
    const { temporaryLimit, revertLimit, expiresAt } = body;

    const validationError = validateOverrideInput(
      temporaryLimit,
      revertLimit,
      expiresAt
    );
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const { client } = auth;

    // Get user's team
    const { data: userTeam } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userId)
      .limit(1)
      .single();

    if (!userTeam) {
      return NextResponse.json(
        { error: "User team not found" },
        { status: 404 }
      );
    }

    // 1. Insert override record
    const { error: insertError } = await client
      .from("rate_limit_overrides")
      .insert({
        team_id: userTeam.team,
        temporary_limit: temporaryLimit,
        revert_limit: revertLimit,
        expires_at: expiresAt,
        created_by: auth.user.email,
      });

    if (insertError) throw insertError;

    // 2. Immediately apply the temporary limit
    const { error: updateError } = await client
      .from("teams")
      .update({ rate_limit_month: temporaryLimit })
      .eq("id", userTeam.team);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Create override error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE: Cancel/remove an active override and revert the team's monthly limit
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const { id: userId } = await params;
    const idError = validateNumericId(userId, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const overrideId = searchParams.get("overrideId");

    if (!overrideId) {
      return NextResponse.json(
        { error: "overrideId query parameter is required" },
        { status: 400 }
      );
    }

    const overrideIdError = validateUUID(overrideId, "overrideId");
    if (overrideIdError) {
      return NextResponse.json({ error: overrideIdError }, { status: 400 });
    }

    const { client } = auth;

    // Get user's team
    const { data: userTeam } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userId)
      .limit(1)
      .single();

    if (!userTeam) {
      return NextResponse.json(
        { error: "User team not found" },
        { status: 404 }
      );
    }

    // Fetch the override to verify it belongs to this team and is still active
    const { data: override, error: fetchError } = await client
      .from("rate_limit_overrides")
      .select("id, team_id, revert_limit, applied")
      .eq("id", overrideId)
      .eq("team_id", userTeam.team)
      .single();

    if (fetchError || !override) {
      return NextResponse.json(
        { error: "Override not found" },
        { status: 404 }
      );
    }

    if (override.applied) {
      return NextResponse.json(
        { error: "Override has already been applied and cannot be cancelled" },
        { status: 409 }
      );
    }

    // 1. Delete the override record
    const { error: deleteError } = await client
      .from("rate_limit_overrides")
      .delete()
      .eq("id", overrideId);

    if (deleteError) throw deleteError;

    // 2. Revert team's monthly limit to the override's revert_limit
    //    (since the temporary limit is currently active, cancelling should
    //     apply the revert value immediately)
    const { error: updateError } = await client
      .from("teams")
      .update({ rate_limit_month: override.revert_limit })
      .eq("id", userTeam.team);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete override error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
