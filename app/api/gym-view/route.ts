import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const origins = new Set(["https://www.daypassgyms.com", "https://daypassgyms.com"]);
const botPattern = /bot\b|crawler|spider|slurp|headless|preview|curl|wget/i;

export async function POST(request: NextRequest) {
  // Only the public production site may report activity. Do not accept
  // cross-site requests, non-browser traffic or the admin's own visits.
  if (
    !origins.has(request.headers.get("origin") ?? "") ||
    request.headers.get("sec-fetch-site") === "cross-site" ||
    !request.headers.get("content-type")?.startsWith("application/json")
  ) {
    return NextResponse.json({ error: "Invalid request" }, { status: 403 });
  }

  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || botPattern.test(userAgent) || request.cookies.get("admin_auth")?.value === "true") {
    return new NextResponse(null, { status: 204 });
  }

  try {
    const body = await request.json();
    const spotId = body?.spot_id;

    if (typeof spotId !== "number" || !Number.isSafeInteger(spotId) || spotId <= 0) {
      return NextResponse.json({ error: "Invalid spot_id" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin.rpc("record_gym_profile_view", { p_spot_id: spotId });

    if (error) {
      console.error("Gym profile view tracking error:", error.code);
      return NextResponse.json({ error: "Could not record view" }, { status: 500 });
    }
    if (data !== true) return NextResponse.json({ error: "Gym not found" }, { status: 404 });

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
