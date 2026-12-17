import { NextResponse } from "next/server";
import { isAdminSession } from "@/lib/adminSession";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

function failed(error: unknown) {
  console.error("Admin reports operation failed", error);
  return json({ error: "Could not complete admin operation." }, 500);
}

export async function GET() {
  if (!(await isAdminSession())) return json({ error: "Unauthorized" }, 401);

  const [reports, improvements] = await Promise.all([
    supabaseAdmin.from("spot_reports").select("*").order("created_at", { ascending: false }),
    supabaseAdmin.from("spot_improvements").select(`
      id, spot_id, user_id, comment, photo_url, created_at,
      spots (id, name, type, lat, lng)
    `).order("created_at", { ascending: false }),
  ]);
  if (reports.error || improvements.error) return failed(reports.error || improvements.error);

  const reportRows = reports.data || [];
  const spotIds = [...new Set(reportRows.map((row) => row.spot_id))];
  const userIds = [...new Set(reportRows.map((row) => row.user_id).filter(Boolean))];

  const [spots, profiles] = await Promise.all([
    spotIds.length
      ? supabaseAdmin.from("spots").select("id, name, type, lat, lng, description, source, user_id, community_owned").in("id", spotIds)
      : Promise.resolve({ data: [], error: null }),
    userIds.length
      ? supabaseAdmin.from("profiles").select("id, username").in("id", userIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (spots.error || profiles.error) return failed(spots.error || profiles.error);

  return json({
    reports: reportRows,
    improvements: improvements.data || [],
    spots: spots.data || [],
    profiles: profiles.data || [],
  });
}

export async function POST(request: Request) {
  if (!(await isAdminSession())) return json({ error: "Unauthorized" }, 401);
  // Cookie-authenticated mutations must come from the same origin.
  if (request.headers.get("origin") !== new URL(request.url).origin ||
      request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json")) {
    return json({ error: "Invalid request origin" }, 403);
  }

  let body: { action?: unknown; id?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }
  if (!body || typeof body.id !== "number" || !Number.isSafeInteger(body.id) || body.id <= 0) {
    return json({ error: "Invalid ID" }, 400);
  }
  const id = body.id;

  if (body.action === "ignore-report") {
    const { error } = await supabaseAdmin.from("spot_reports").delete().eq("id", id);
    return error ? failed(error) : json({ ok: true });
  }
  if (body.action === "delete-spot") {
    const { error } = await supabaseAdmin.from("spots").delete().eq("id", id);
    return error ? failed(error) : json({ ok: true });
  }
  if (body.action === "reject-improvement") {
    const { error } = await supabaseAdmin.from("spot_improvements").delete().eq("id", id);
    return error ? failed(error) : json({ ok: true });
  }
  if (body.action === "accept-improvement") {
    // Read the stored submission, not untrusted text/photo/spot IDs from the browser.
    const { data: item, error: itemError } = await supabaseAdmin
      .from("spot_improvements").select("spot_id, comment, photo_url").eq("id", id).maybeSingle();
    if (itemError) return failed(itemError);
    if (!item) return json({ error: "Improvement not found" }, 404);

    const { data: spot, error: spotError } = await supabaseAdmin
      .from("spots").select("description").eq("id", item.spot_id).maybeSingle();
    if (spotError) return failed(spotError);
    if (!spot) return json({ error: "Gym not found" }, 404);

    const updated: { community_owned: boolean; photo_url?: string; description?: string } = {
      community_owned: true,
    };
    if (item.photo_url) updated.photo_url = item.photo_url;
    if (item.comment) updated.description = spot.description
      ? spot.description + "\n\n" + item.comment : item.comment;

    const { error: updateError } = await supabaseAdmin.from("spots")
      .update(updated).eq("id", item.spot_id);
    if (updateError) return failed(updateError);
    const { error: deleteError } = await supabaseAdmin.from("spot_improvements").delete().eq("id", id);
    return deleteError ? failed(deleteError) : json({ ok: true });
  }
  return json({ error: "Invalid action" }, 400);
}
