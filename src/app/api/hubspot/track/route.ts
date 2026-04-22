import { NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/shared/lib/supabase/server";
import { validateHubspotTrackInput } from "@/shared/lib/validation";

const HUBSPOT_ACCESS_TOKEN = process.env.HUBSPOT_ACCESS_TOKEN;
const HUBSPOT_PORTAL_ID = process.env.HUBSPOT_PORTAL_ID || "45906594";

export async function POST(request: Request) {
  try {
    // Verify the caller is authenticated
    const auth = await getAuthenticatedClient(request);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { eventName, email, properties = {} } = body;

    const validationError = validateHubspotTrackInput(
      eventName,
      email,
      properties
    );
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    if (!HUBSPOT_ACCESS_TOKEN) {
      console.error("HUBSPOT_ACCESS_TOKEN not configured");
      return NextResponse.json({ ok: true });
    }

    // HubSpot custom event names use the format pe{portalId}_{event_name}
    const hubspotEventName = `pe${HUBSPOT_PORTAL_ID}_${eventName}`;

    const hubspotBody: Record<string, unknown> = {
      eventName: hubspotEventName,
      properties: {
        ...properties,
        hs_page_url: properties.page_url || undefined,
      },
    };

    // Identify contact by email if provided
    if (email) {
      hubspotBody.email = email;
    }

    const res = await fetch("https://api.hubapi.com/events/v3/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${HUBSPOT_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(hubspotBody),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`HubSpot API error ${res.status}: ${text}`);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("HubSpot track error:", error);
    // Never break the client
    return NextResponse.json({ ok: true });
  }
}
