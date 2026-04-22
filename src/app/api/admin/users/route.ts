import { NextResponse } from "next/server";
import { requireAdmin, isAdminError } from "@/shared/lib/admin-auth";
import {
  validateSearchQuery,
  validateSortParam,
  validateSortOrder,
  validatePaginationParams,
} from "@/shared/lib/validation";

interface UserRow {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
  updated_at: string | null;
  status: string | null;
  details: {
    company?: string;
    job_position?: string;
    intended_use?: string;
  } | null;
  hubspot_id: string | null;
}

interface UserTeamRow {
  user: string;
  team: string;
  permissions: string;
  teams: {
    id: string;
    name: string;
    rate_limit_month: number;
    rate_limit_minute: number;
  } | null;
}

interface TeamInfo {
  teamId: string;
  teamName: string;
  rateLimitMonth: number;
  rateLimitMinute: number;
  permissions: string;
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const { searchParams } = new URL(request.url);

    // Validate pagination
    const paginationResult = validatePaginationParams(
      searchParams.get("page"),
      searchParams.get("limit")
    );
    if (typeof paginationResult === "string") {
      return NextResponse.json({ error: paginationResult }, { status: 400 });
    }
    const { page, limit, offset } = paginationResult;

    // Validate sort
    const allowedSorts = ["email", "name", "created_at"] as const;
    const sortColumn = validateSortParam(
      searchParams.get("sort"),
      allowedSorts,
      "created_at"
    );
    const order = validateSortOrder(searchParams.get("order"));

    // Validate search
    const searchResult = validateSearchQuery(searchParams.get("search"));
    if (typeof searchResult === "string") {
      return NextResponse.json({ error: searchResult }, { status: 400 });
    }
    const { sanitized: search } = searchResult;

    const client = auth.client;

    // Build query — company lives in details->company, not a top-level column
    let query = client
      .from("users")
      .select(
        "id, email, name, created_at, updated_at, status, details, hubspot_id",
        { count: "exact" }
      );

    // Apply search filter (search name/email; company is in jsonb so we skip it)
    if (search) {
      query = query.or(`email.ilike.%${search}%,name.ilike.%${search}%`);
    }

    // Apply sort and pagination
    query = query
      .order(sortColumn, { ascending: order })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) throw error;

    const users = (data ?? []) as unknown as UserRow[];

    // Fetch team rate limits for each user
    const userIds = users.map((u) => u.id);
    let usersWithTeams = users.map((u) => ({
      ...u,
      company: u.details?.company ?? null,
      job_position: u.details?.job_position ?? null,
      intended_use: u.details?.intended_use ?? null,
      team: null as TeamInfo | null,
    }));

    if (userIds.length > 0) {
      const { data: userTeamsData } = await client
        .from("users_teams")
        .select(
          "user, team, permissions, teams(id, name, rate_limit_month, rate_limit_minute)"
        )
        .in("user", userIds);

      const userTeams = (userTeamsData ?? []) as unknown as UserTeamRow[];

      const teamMap = new Map<string, TeamInfo>();
      for (const ut of userTeams) {
        const team = ut.teams;
        if (team) {
          teamMap.set(ut.user, {
            teamId: team.id,
            teamName: team.name,
            rateLimitMonth: team.rate_limit_month,
            rateLimitMinute: team.rate_limit_minute,
            permissions: ut.permissions,
          });
        }
      }

      usersWithTeams = users.map((u) => ({
        ...u,
        company: u.details?.company ?? null,
        job_position: u.details?.job_position ?? null,
        intended_use: u.details?.intended_use ?? null,
        team: teamMap.get(u.id) || null,
      }));
    }

    return NextResponse.json({
      users: usersWithTeams,
      total: count || 0,
      page,
      limit,
    });
  } catch (error) {
    console.error("Admin users error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
