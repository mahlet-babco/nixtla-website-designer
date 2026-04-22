import { NextResponse } from "next/server";
import { validateRateLimits, validateNumericId } from "@/shared/lib/validation";
import { requireAdmin, isAdminError } from "@/shared/lib/admin-auth";

export async function PATCH(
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
    const { rateLimitMonth, rateLimitMinute } = body;

    const validationError = validateRateLimits(rateLimitMonth, rateLimitMinute);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const { client } = auth;

    // Get the user's team
    const { data: userTeam, error: utError } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userId)
      .limit(1)
      .single();

    if (utError || !userTeam) {
      return NextResponse.json(
        { error: "User team not found" },
        { status: 404 }
      );
    }

    // Update team rate limits
    const teamId = (userTeam as unknown as { team: string }).team;
    const { error: updateError } = await client
      .from("teams")
      .update({
        rate_limit_month: rateLimitMonth,
        rate_limit_minute: rateLimitMinute,
      })
      .eq("id", teamId);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      rateLimitMonth,
      rateLimitMinute,
    });
  } catch (error) {
    console.error("Rate limits update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
