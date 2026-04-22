import { NextResponse } from "next/server";
import { getAuthenticatedUser, createServiceClient } from "@/shared/lib/supabase/server";

/**
 * POST /api/team/clamp-limits
 *
 * Ensures the authenticated user's team has rate_limit_minute <= rate_limit_month.
 * If not, rewrites rate_limit_minute = rate_limit_month.
 */
export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const client = createServiceClient();

    // Find user row
    const { data: userData, error: userError } = await client
      .from("users")
      .select("id")
      .eq("email", user.email)
      .single() as { data: { id: number } | null; error: unknown };

    if (userError || !userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Find team
    const { data: teamLink, error: teamLinkError } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userData.id)
      .limit(1)
      .single() as { data: { team: number } | null; error: unknown };

    if (teamLinkError || !teamLink) {
      return NextResponse.json({ error: "No team found" }, { status: 404 });
    }

    const { data: teamData, error: teamError } = await client
      .from("teams")
      .select("id, rate_limit_month, rate_limit_minute")
      .eq("id", teamLink.team)
      .single() as { data: { id: number; rate_limit_month: number; rate_limit_minute: number } | null; error: unknown };

    if (teamError || !teamData) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Clamp minute to month if needed
    if (
      teamData.rate_limit_minute != null &&
      teamData.rate_limit_month != null &&
      teamData.rate_limit_minute > teamData.rate_limit_month
    ) {
      const { error: updateError } = await client
        .from("teams")
        .update({ rate_limit_minute: teamData.rate_limit_month } as never)
        .eq("id", teamData.id);

      if (updateError) throw updateError;

      return NextResponse.json({
        clamped: true,
        rate_limit_minute: teamData.rate_limit_month,
      });
    }

    return NextResponse.json({ clamped: false });
  } catch (error) {
    console.error("Team clamp-limits error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
