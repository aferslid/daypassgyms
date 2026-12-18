import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isAdminSession } from "@/lib/adminSession";
import { allowedEventTypes, isTrackingRequest, isBotUserAgent } from "@/lib/gymImpact";

export async function POST(request: NextRequest) {
  // Match the profile-view endpoint: production first-party requests only.
  if (!isTrackingRequest(request.headers)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 403 });
  }

  if (isBotUserAgent(request.headers.get("user-agent")) || await isAdminSession()) {
    return new NextResponse(null, { status: 204 });
  }

  try {
    const body = await request.json();
    const spotId = body?.spot_id;
    const eventType = body?.event_type;
    const visitorId =
      typeof body?.visitor_id === "string" && body.visitor_id.length <= 100
        ? body.visitor_id
        : null;

    if (typeof spotId !== "number" || !Number.isSafeInteger(spotId) || spotId <= 0) {
      return NextResponse.json({ error: "Invalid spot_id" }, { status: 400 });
    }

    if (!allowedEventTypes.some(type => type === eventType)) {
      return NextResponse.json({ error: "Invalid event_type" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("outbound_clicks")
      .insert({
        spot_id: spotId,
        event_type: eventType,
        visitor_id: visitorId,
      });

    if (error) {
      console.error("Outbound click insert error:", error.code);
      return NextResponse.json({ error: "Could not record click" }, { status: 500 });
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
