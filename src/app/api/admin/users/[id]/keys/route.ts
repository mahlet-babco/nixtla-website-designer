import { NextResponse } from "next/server";
import { createServiceClient } from "@/shared/lib/supabase/server";
import { requireAdmin, isAdminError, auditLog } from "@/shared/lib/admin-auth";
import {
  validateNumericId,
  validateAdminKeyCreateInput,
  validateAdminKeyUpdateInput,
} from "@/shared/lib/validation";

function generateApiKey(): string {
  const bytes = new Uint8Array(40);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `nixak-${hex}`;
}

function truncateKey(value: string): string {
  if (value.length <= 16) return value;
  return `${value.slice(0, 10)}...${value.slice(-6)}`;
}

async function getUserTeamId(client: ReturnType<typeof createServiceClient>, userId: number): Promise<number | null> {
  const { data: userTeam, error } = await client
    .from("users_teams")
    .select("team")
    .eq("user", userId)
    .limit(1)
    .single();

  if (error || !userTeam) return null;
  return (userTeam as unknown as { team: number }).team;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const { id: userIdStr } = await params;
    const idError = validateNumericId(userIdStr, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }
    const userId = Number(userIdStr);

    const { client } = auth;

    const teamId = await getUserTeamId(client, userId);
    if (!teamId) {
      return NextResponse.json({ keys: [] });
    }

    const { data: keys, error: keysError } = await client
      .from("keys")
      .select(
        "id, name, value, status, rate_limit_month, rate_limit_minute, created_at"
      )
      .eq("team", teamId)
      .order("created_at", { ascending: false });

    if (keysError) throw keysError;

    // Truncate key values — never send full keys to the frontend
    const safeKeys = (keys ?? []).map((k: { id: number; name: string | null; value: string; status: string; rate_limit_month: number; rate_limit_minute: number; created_at: string }) => ({
      ...k,
      value: truncateKey(k.value),
    }));

    return NextResponse.json({ keys: safeKeys, teamId });
  } catch (error) {
    console.error("Admin keys error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/** Admin: create a new API key for the user's team */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const { id: userIdStr } = await params;
    const idError = validateNumericId(userIdStr, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }
    const userId = Number(userIdStr);

    const { client } = auth;

    const teamId = await getUserTeamId(client, userId);
    if (!teamId) {
      return NextResponse.json({ error: "User has no team" }, { status: 400 });
    }

    const body = await request.json();
    const { name } = body;

    const nameError = validateAdminKeyCreateInput(name);
    if (nameError) {
      return NextResponse.json({ error: nameError }, { status: 400 });
    }

    // Fetch team limits to use as defaults
    const { data: team, error: teamError } = await client
      .from("teams")
      .select("rate_limit_month, rate_limit_minute")
      .eq("id", teamId)
      .single();

    if (teamError || !team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    const value = generateApiKey();

    const { data, error } = await client
      .from("keys")
      .insert({
        value,
        name: name.trim(),
        team: teamId,
        status: "active",
        rate_limit_month: team.rate_limit_month,
        rate_limit_minute: team.rate_limit_minute,
      })
      .select(
        "id, name, value, status, rate_limit_month, rate_limit_minute, created_at"
      )
      .single();

    if (error) throw error;

    await auditLog({
      admin_email: auth.user.email,
      action: "key_created",
      target_user_id: String(userId),
      details: { key_id: data.id, key_name: name.trim(), team_id: teamId },
    });

    // Return full value only once at creation time, truncated in the response key
    return NextResponse.json({
      key: { ...data, value: truncateKey(data.value) },
      fullValue: value,
    });
  } catch (error) {
    console.error("Admin key creation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/** Admin: update a key's name or status */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (isAdminError(auth)) return auth;

    const { id: userIdStr } = await params;
    const idError = validateNumericId(userIdStr, "user ID");
    if (idError) {
      return NextResponse.json({ error: idError }, { status: 400 });
    }
    const userId = Number(userIdStr);

    const { client } = auth;

    const body = await request.json();
    const { keyId, name, status } = body;

    const updateError = validateAdminKeyUpdateInput(keyId, name, status);
    if (updateError) {
      return NextResponse.json({ error: updateError }, { status: 400 });
    }

    // Verify the key belongs to this user's team
    const teamId = await getUserTeamId(client, userId);
    if (!teamId) {
      return NextResponse.json({ error: "User has no team" }, { status: 400 });
    }

    const { data: existingKey, error: lookupError } = await client
      .from("keys")
      .select("id, team")
      .eq("id", keyId)
      .single();

    if (lookupError || !existingKey) {
      return NextResponse.json({ error: "Key not found" }, { status: 404 });
    }

    if (existingKey.team !== teamId) {
      return NextResponse.json(
        { error: "Key does not belong to this user's team" },
        { status: 403 }
      );
    }

    const updateFields: Record<string, unknown> = {};
    if (name !== undefined) {
      updateFields.name = (name as string).trim();
    }
    if (status !== undefined) {
      updateFields.status = status;
    }

    const { data: updated, error } = await client
      .from("keys")
      .update(updateFields)
      .eq("id", keyId)
      .select("id, name, status")
      .single();

    if (error) throw error;

    await auditLog({
      admin_email: auth.user.email,
      action: "key_updated",
      target_user_id: String(userId),
      details: { key_id: keyId, updates: updateFields },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Admin key update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
