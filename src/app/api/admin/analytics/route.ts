import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, createServiceClient } from "@/shared/lib/supabase/server";
import { validateAnalyticsPeriod, type AnalyticsPeriod } from "@/shared/lib/validation";

const PLAUSIBLE_API_KEY = process.env.PLAUSIBLE_API_KEY;
const PLAUSIBLE_URL = "https://plausible.io/api/v2/query";
const SITE_ID = "nixtla.io";

type Period = "day" | "7d" | "30d" | "3mo";

type PlausibleResult = {
  results: Array<{ dimensions: string[]; metrics: number[] }>;
  error: string | null;
};

type CallsBookedResult = {
  data: Array<{ created_at: string }>;
  error: string | null;
};

function getPeriodConfig(period: Period) {
  switch (period) {
    case "day":
      return { dateRange: "day", timeDimension: "time:hour" };
    case "7d":
      return { dateRange: "7d", timeDimension: "time:day" };
    case "30d":
      return { dateRange: "30d", timeDimension: "time:day" };
    case "3mo":
      return { dateRange: "3mo", timeDimension: "time:week" };
    default:
      return { dateRange: "30d", timeDimension: "time:day" };
  }
}

// Never throws — captures errors per-query so partial failures degrade gracefully
async function plausibleQuery(
  label: string,
  body: Record<string, unknown>
): Promise<PlausibleResult & { label: string }> {
  try {
    const res = await fetch(PLAUSIBLE_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PLAUSIBLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ site_id: SITE_ID, ...body }),
    });
    if (!res.ok) {
      const text = await res.text();
      return { label, results: [], error: `Plausible API ${res.status}: ${text}` };
    }
    // Read as text first so we can include status + body in the error if JSON parsing fails
    const status = res.status;
    let rawText: string | undefined;
    try {
      rawText = await res.text();
      const json = JSON.parse(rawText);
      return { label, results: json.results ?? [], error: null };
    } catch (parseError) {
      const msg = (parseError as { message?: string })?.message ?? String(parseError);
      return {
        label,
        results: [],
        error: `JSON parse error (status: ${status}, body: ${rawText ?? "<unreadable>"}): ${msg}`,
      };
    }
  } catch (e) {
    return { label, results: [], error: (e as { message?: string })?.message ?? String(e) };
  }
}

function getDateRangeForSupabase(period: Period): { start: Date; end: Date } {
  const end = new Date();
  const start = new Date();
  switch (period) {
    case "day":
      start.setHours(0, 0, 0, 0);
      break;
    case "7d":
      start.setDate(start.getDate() - 7);
      break;
    case "30d":
      start.setDate(start.getDate() - 30);
      break;
    case "3mo":
      start.setMonth(start.getMonth() - 3);
      break;
  }
  return { start, end };
}

export async function GET(request: NextRequest) {
  // Auth check — wrapped so auth failures always return 401, never 500
  let user;
  try {
    user = await getAuthenticatedUser(request);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!user?.email?.endsWith("@nixtla.io")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Validate Plausible configuration
  if (!PLAUSIBLE_API_KEY) {
    return NextResponse.json(
      { error: "PLAUSIBLE_API_KEY is not configured" },
      { status: 503 }
    );
  }

  try {
    const periodResult = validateAnalyticsPeriod(request.nextUrl.searchParams.get("period"));
    if (!["day", "7d", "30d", "3mo"].includes(periodResult)) {
      return NextResponse.json({ error: periodResult }, { status: 400 });
    }
    const period = periodResult as AnalyticsPeriod;
    const { dateRange, timeDimension } = getPeriodConfig(period);

    // Get calls booked date range for Supabase query
    const { start: supabaseStart } = getDateRangeForSupabase(period);

    // Define all Plausible queries as named entries so the count can be derived dynamically
    const plausibleQueries: Array<[string, Record<string, unknown>]> = [
      ["aggregate", {
        metrics: ["visitors", "visits", "pageviews", "bounce_rate", "visit_duration", "views_per_visit"],
        date_range: dateRange,
      }],
      ["timeseries", {
        metrics: ["visitors", "pageviews"],
        date_range: dateRange,
        dimensions: [timeDimension],
      }],
      ["pages", {
        metrics: ["visitors", "pageviews"],
        date_range: dateRange,
        dimensions: ["event:page"],
        order_by: [["visitors", "desc"]],
        pagination: { limit: 10 },
      }],
      ["sources", {
        metrics: ["visitors"],
        date_range: dateRange,
        dimensions: ["visit:source"],
        order_by: [["visitors", "desc"]],
        pagination: { limit: 10 },
      }],
      ["countries", {
        metrics: ["visitors"],
        date_range: dateRange,
        dimensions: ["visit:country_name"],
        order_by: [["visitors", "desc"]],
        pagination: { limit: 10 },
      }],
      ["browsers", {
        metrics: ["visitors"],
        date_range: dateRange,
        dimensions: ["visit:browser"],
        order_by: [["visitors", "desc"]],
        pagination: { limit: 5 },
      }],
      ["devices", {
        metrics: ["visitors"],
        date_range: dateRange,
        dimensions: ["visit:device"],
        order_by: [["visitors", "desc"]],
      }],
      ["events", {
        metrics: ["visitors", "events"],
        date_range: dateRange,
        dimensions: ["event:name"],
        order_by: [["events", "desc"]],
        pagination: { limit: 20 },
      }],
      ["segment_nixtlaverse", {
        metrics: ["visitors"],
        date_range: dateRange,
        filters: [["is", "event:hostname", ["nixtlaverse.nixtla.io"]]],
      }],
      ["segment_dashboard", {
        metrics: ["visitors"],
        date_range: dateRange,
        filters: [
          ["is", "event:hostname", ["nixtla.io"]],
          ["matches", "event:page", ["/dashboard*"]],
        ],
      }],
      ["segment_docs", {
        metrics: ["visitors"],
        date_range: dateRange,
        filters: [
          ["is", "event:hostname", ["nixtla.io"]],
          ["matches", "event:page", ["/docs*", "/documentation*"]],
        ],
      }],
      ["segment_other", {
        metrics: ["visitors"],
        date_range: dateRange,
        filters: [
          ["is", "event:hostname", ["nixtla.io"]],
          ["not", ["matches", "event:page", ["/dashboard*", "/docs*", "/documentation*"]]],
        ],
      }],
    ];

    // Supabase calls booked query — runs in parallel with Plausible queries
    const callsBookedQuery: Promise<CallsBookedResult> = (async () => {
      try {
        const serviceClient = createServiceClient();
        const { data, error } = await serviceClient
          .from("logs")
          .select("created_at")
          .eq("event", "call_booked")
          .gte("created_at", supabaseStart.toISOString())
          .order("created_at", { ascending: true }) as { data: Array<{ created_at: string }> | null; error: unknown };

        if (error) throw error;
        return { data: data || [], error: null };
      } catch (e) {
        console.error("Calls booked query error:", e);
        return { data: [], error: (e as { message?: string })?.message ?? String(e) };
      }
    })();

    // Run ALL queries in parallel — Plausible + Supabase together
    const [callsBookedRes, ...plausibleResults] = await Promise.all([
      callsBookedQuery,
      ...plausibleQueries.map(([label, body]) => plausibleQuery(label, body)),
    ]);

    // Index results by label for easy lookup
    const byLabel = Object.fromEntries(plausibleResults.map((r) => [r.label, r]));

    const aggregateRes = byLabel["aggregate"];
    const timeseriesRes = byLabel["timeseries"];
    const pagesRes = byLabel["pages"];
    const sourcesRes = byLabel["sources"];
    const countriesRes = byLabel["countries"];
    const browsersRes = byLabel["browsers"];
    const devicesRes = byLabel["devices"];
    const eventsRes = byLabel["events"];
    const segNixtlaverseRes = byLabel["segment_nixtlaverse"];
    const segDashboardRes = byLabel["segment_dashboard"];
    const segDocsRes = byLabel["segment_docs"];
    const segOtherRes = byLabel["segment_other"];

    // Collect errors from Plausible queries
    const plausibleErrors = plausibleResults.filter((r) => r.error !== null);

    // If ALL Plausible queries failed, derive the threshold dynamically — no hardcoded count
    if (plausibleErrors.length === plausibleQueries.length) {
      const firstError = plausibleErrors[0].error!;
      console.error("All Plausible queries failed:", firstError);
      return NextResponse.json(
        { error: `Plausible API error: ${firstError}` },
        { status: 502 }
      );
    }

    // Collect all errors (Plausible + Supabase) to include in response so callers
    // can distinguish a failed query from an empty result
    const allErrors: Array<{ label: string; error: string }> = [
      ...plausibleErrors.map((r) => ({ label: r.label, error: r.error! })),
      ...(callsBookedRes.error ? [{ label: "calls_booked", error: callsBookedRes.error }] : []),
    ];

    // Log any partial errors but continue with available data
    if (allErrors.length > 0) {
      console.warn(
        "Some analytics queries failed:",
        allErrors.map((e) => `${e.label}: ${e.error}`)
      );
    }

    // Process calls booked into timeseries buckets
    const callsTimeseries = bucketCallsBooked(callsBookedRes.data, period, timeDimension);

    return NextResponse.json({
      aggregate: (aggregateRes.results[0] as { metrics?: number[] } | undefined)?.metrics || [],
      timeseries: timeseriesRes.results.map((r) => ({
        time: r.dimensions[0],
        visitors: r.metrics[0],
        pageviews: r.metrics[1],
      })),
      pages: pagesRes.results.map((r) => ({
        page: r.dimensions[0],
        visitors: r.metrics[0],
        pageviews: r.metrics[1],
      })),
      sources: sourcesRes.results.map((r) => ({
        source: r.dimensions[0],
        visitors: r.metrics[0],
      })),
      countries: countriesRes.results.map((r) => ({
        country: r.dimensions[0],
        visitors: r.metrics[0],
      })),
      browsers: browsersRes.results.map((r) => ({
        browser: r.dimensions[0],
        visitors: r.metrics[0],
      })),
      devices: devicesRes.results.map((r) => ({
        device: r.dimensions[0],
        visitors: r.metrics[0],
      })),
      events: eventsRes.results.map((r) => ({
        name: r.dimensions[0],
        visitors: r.metrics[0],
        count: r.metrics[1],
      })),
      segments: {
        nixtlaverse: (segNixtlaverseRes.results[0] as { metrics?: number[] } | undefined)?.metrics?.[0] || 0,
        dashboard: (segDashboardRes.results[0] as { metrics?: number[] } | undefined)?.metrics?.[0] || 0,
        docs: (segDocsRes.results[0] as { metrics?: number[] } | undefined)?.metrics?.[0] || 0,
        other: (segOtherRes.results[0] as { metrics?: number[] } | undefined)?.metrics?.[0] || 0,
      },
      callsBooked: {
        total: callsBookedRes.data.length,
        timeseries: callsTimeseries,
      },
      ...(allErrors.length > 0
        ? { errors: allErrors.map((e) => `${e.label}: ${e.error}`) }
        : {}),
    });
  } catch (err) {
    console.error("Admin analytics unexpected error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function bucketCallsBooked(
  rows: Array<{ created_at: string }>,
  period: Period,
  _timeDimension: string
): Array<{ time: string; count: number }> {
  if (!rows.length) return [];

  const buckets = new Map<string, number>();

  for (const row of rows) {
    const d = new Date(row.created_at);
    let key: string;

    switch (period) {
      case "day":
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:00:00`;
        break;
      case "3mo": {
        // Week bucket — round to Monday
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d);
        monday.setDate(diff);
        key = monday.toISOString().split("T")[0];
        break;
      }
      default:
        key = d.toISOString().split("T")[0];
        break;
    }

    buckets.set(key, (buckets.get(key) || 0) + 1);
  }

  return Array.from(buckets.entries())
    .map(([time, count]) => ({ time, count }))
    .sort((a, b) => a.time.localeCompare(b.time));
}
