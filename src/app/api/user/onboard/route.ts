import { NextResponse } from "next/server";
import {
  getAuthenticatedClient,
  createServiceClient,
} from "@/shared/lib/supabase/server";
import { validateOnboardInput } from "@/shared/lib/validation";
import {
  getUserByEmail,
  createUser,
  createTeam,
  addUserToTeam,
  getUserTeams,
  DEFAULT_RATE_LIMIT_MONTH,
  DEFAULT_RATE_LIMIT_MINUTE,
  DEFAULT_REVERT_LIMIT_MONTH,
} from "@/shared/lib/supabase/queries";

export async function POST(request: Request) {
  try {
    // --- Authentication (verify caller identity via JWT) ---
    const auth = await getAuthenticatedClient(request);
    if (!auth) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { user: authUser } = auth;

    const body = await request.json();
    const { email, name } = body;

    const validationError = validateOnboardInput(email, name);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    // The authenticated user's email must match the request email
    if (authUser.email !== email) {
      return NextResponse.json(
        { error: "Email does not match authenticated user" },
        { status: 403 }
      );
    }

    // Use the service client for all DB operations to bypass RLS.
    // Auth is already validated above; the RLS-scoped client cannot
    // reliably insert into tables the user doesn't have rows in yet.
    const serviceClient = createServiceClient();

    // Check if user already exists
    const existingUser = await getUserByEmail(serviceClient, email);

    if (existingUser) {
      // User exists — check if they have a team (may be missing from a previous partial failure)
      const teams = await getUserTeams(serviceClient, existingUser.id);

      if (!teams || teams.length === 0) {
        // User exists but has no team — create one (recovery from partial failure)
        const team = await createTeam(
          serviceClient,
          "Personal",
          DEFAULT_RATE_LIMIT_MONTH,
          DEFAULT_RATE_LIMIT_MINUTE
        );
        await addUserToTeam(serviceClient, existingUser.id, team.id, "admin");

        const expiresAt = new Date();
        expiresAt.setMonth(expiresAt.getMonth() + 1);
        await serviceClient.from("rate_limit_overrides").insert({
          team_id: team.id,
          temporary_limit: DEFAULT_RATE_LIMIT_MONTH,
          revert_limit: DEFAULT_REVERT_LIMIT_MONTH,
          expires_at: expiresAt.toISOString(),
          created_by: "system:onboard",
        } as never);

        return NextResponse.json({
          user: existingUser,
          team,
          isNew: false,
        });
      }

      const firstTeam = teams[0]?.teams ?? null;
      return NextResponse.json({
        user: existingUser,
        team: firstTeam,
        isNew: false,
      });
    }

    // Create new user
    const newUser = await createUser(serviceClient, email, name);

    // Create personal team with default rate limits (10k/month trial)
    const team = await createTeam(
      serviceClient,
      "Personal",
      DEFAULT_RATE_LIMIT_MONTH,
      DEFAULT_RATE_LIMIT_MINUTE
    );

    // Link user to team
    await addUserToTeam(serviceClient, newUser.id, team.id, "admin");

    // Schedule automatic revert: after 1 month the limit drops to DEFAULT_REVERT_LIMIT_MONTH (0)
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1);

    await serviceClient.from("rate_limit_overrides").insert({
      team_id: team.id,
      temporary_limit: DEFAULT_RATE_LIMIT_MONTH,
      revert_limit: DEFAULT_REVERT_LIMIT_MONTH,
      expires_at: expiresAt.toISOString(),
      created_by: "system:onboard",
    } as never);

    return NextResponse.json({
      user: newUser,
      team,
      isNew: true,
    });
  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
