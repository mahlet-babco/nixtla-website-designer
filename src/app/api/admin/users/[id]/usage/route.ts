import { NextResponse } from "next/server";
import { requireAdmin, isAdminError } from "@/shared/lib/admin-auth";
import {
  type UsagePeriod,
  getStartDate,
  getBucketKey,
  generateAllBuckets,
} from "@/shared/lib/usage-bucketing";
import {
  validateNumericId,
  validateUsagePeriod,
} from "@/shared/lib/validation";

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

    const { searchParams } = new URL(request.url);
    const periodResult = validateUsagePeriod(searchParams.get("period"));
    if (!["daily", "weekly", "monthly"].includes(periodResult)) {
      return NextResponse.json({ error: periodResult }, { status: 400 });
    }
    const period = periodResult as UsagePeriod;

    const { client } = auth;

    // 1. Get user's team
    const { data: userTeam, error: utError } = await client
      .from("users_teams")
      .select("team")
      .eq("user", userId)
      .limit(1)
      .single();

    if (utError || !userTeam) {
      return NextResponse.json({
        stats: { totalRequests: 0, maxRequests: 0, maxRequestsPerMinute: 0 },
        dailyUsage: generateAllBuckets(period).map((date) => ({
          date,
          count: 0,
        })),
      });
    }

    const teamId = (userTeam as unknown as { team: string }).team;

    // 2. Get team rate limits
    const { data: teamData, error: teamError } = await client
      .from("teams")
      .select("rate_limit_month, rate_limit_minute")
      .eq("id", teamId)
      .single();

    if (teamError) throw teamError;

    // 3. Get keys for team
    const { data: teamKeys, error: keysError } = await client
      .from("keys")
      .select("id")
      .eq("team", teamId);

    if (keysError) throw keysError;

    const keyIds = (teamKeys ?? []).map((k: { id: string }) => k.id);

    // 4. Query requests for the period
    const startDate = getStartDate(period);
    let totalRequests = 0;
    const usageByBucket: Record<string, number> = {};

    if (keyIds.length > 0) {
      // Use head + exact count to get total without row limit truncation
      const { count: totalCount, error: countError } = await client
        .from("requests")
        .select("id", { count: "exact", head: true })
        .in("key", keyIds)
        .gte("created_at", startDate.toISOString());

      if (countError) throw countError;
      totalRequests = totalCount ?? 0;

      // Fetch rows for bucket aggregation — paginate to avoid the 1000-row default limit
      let offset = 0;
      const pageSize = 1000;
      let hasMore = true;

      while (hasMore) {
        const { data: requests, error: reqError } = await client
          .from("requests")
          .select("created_at")
          .in("key", keyIds)
          .gte("created_at", startDate.toISOString())
          .range(offset, offset + pageSize - 1);

        if (reqError) throw reqError;

        for (const req of requests ?? []) {
          const key = getBucketKey(req.created_at, period);
          usageByBucket[key] = (usageByBucket[key] ?? 0) + 1;
        }

        hasMore = (requests?.length ?? 0) === pageSize;
        offset += pageSize;
      }
    }

    // 5. Fill all buckets so chart has no gaps
    const allBuckets = generateAllBuckets(period);
    const dailyUsage = allBuckets.map((date) => ({
      date,
      count: usageByBucket[date] ?? 0,
    }));

    return NextResponse.json({
      stats: {
        totalRequests,
        maxRequests: teamData?.rate_limit_month ?? 0,
        maxRequestsPerMinute: teamData?.rate_limit_minute ?? 0,
      },
      dailyUsage,
    });
  } catch (error) {
    console.error("Admin usage error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
