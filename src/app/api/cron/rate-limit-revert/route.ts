import { NextResponse } from "next/server";
import { createServiceClient } from "@/shared/lib/supabase/server";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error("CRON_SECRET is not configured");
    return NextResponse.json(
      { error: "Server misconfigured" },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const client = createServiceClient();

    // Find all expired, non-applied overrides
    const { data: overrides, error: fetchError } = await client
      .from("rate_limit_overrides")
      .select("id, team_id, revert_limit")
      .eq("applied", false)
      .lte("expires_at", new Date().toISOString()) as {
        data: Array<{ id: string; team_id: number; revert_limit: number }> | null;
        error: unknown;
      };

    if (fetchError) throw fetchError;

    if (!overrides || overrides.length === 0) {
      return NextResponse.json({
        message: "No overrides to process",
        processed: 0,
      });
    }

    let processed = 0;

    for (const override of overrides) {
      // Update team's rate limit
      const { error: updateError } = await client
        .from("teams")
        .update({ rate_limit_month: override.revert_limit } as never)
        .eq("id", override.team_id);

      if (updateError) {
        console.error(
          `Failed to revert team ${override.team_id}:`,
          updateError
        );
        continue;
      }

      // Mark override as applied
      await client
        .from("rate_limit_overrides")
        .update({ applied: true } as never)
        .eq("id", override.id);

      processed++;
    }

    return NextResponse.json({
      message: `Processed ${processed} overrides`,
      processed,
    });
  } catch (error) {
    console.error("Cron rate-limit-revert error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
