import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

import { isAdminSession } from "@/lib/adminSession";
import { isTrackingRequest, isBotUserAgent } from "@/lib/gymImpact";

export async function POST(request: NextRequest) {
  // Only the public production site may report activity. Do not accept
  // cross-site requests, non-browser traffic or the admin's own visits.
  if (!isTrackingRequest(request.headers)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 403 });
  }

  if (isBotUserAgent(request.headers.get("user-agent")) || await isAdminSession()) {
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
