import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { parseMapViewport } from "@/lib/mapViewport";
import { isGymType } from "@/lib/gymType";

export const dynamic = "force-dynamic";

// The map is a public, bounded viewport endpoint, not a generic database proxy.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const viewport = parseMapViewport(params);
  const rawType = params.get("activity");
  if (rawType !== null && rawType !== "" && !isGymType(rawType)) {
    return NextResponse.json({ error: "Invalid activity" }, { status: 400 });
  }
  const spotType = isGymType(rawType) ? rawType : null;
  if (!viewport) {
    return NextResponse.json({ error: "Invalid map viewport" }, { status: 400 });
  }

  const results = await Promise.all(
    viewport.longitudeRanges.map(({ west, east }) =>
      supabaseAdmin.rpc("get_map_markers_v3", {
        min_lat: viewport.south,
        min_lng: west,
        max_lat: viewport.north,
        max_lng: east,
        zoom_level: viewport.zoom,
        spot_type: spotType,
      })
      .select("kind,id,name,type,secondary_types,lat,lng,photo_url,point_count,day_pass_price,week_pass_price,free_trial,currency,shower,google_maps_url")
      .limit(viewport.limit)
    )
  );

  const failed = results.find((result) => result.error);
  if (failed) {
    console.error("Map marker query error", failed.error?.code);
    return NextResponse.json({ error: "Could not load map markers" }, { status: 503 });
  }

  // Explicit field allowlist: no internal source, contributor ID or timestamps.
  const markers = results.flatMap(({ data }) => data || [])
    .slice(0, viewport.limit).map((marker) => ({
      kind: marker.kind,
      id: marker.id,
      name: marker.name,
      type: marker.type,
      secondary_types: marker.secondary_types,
      lat: marker.lat,
      lng: marker.lng,
      point_count: marker.point_count,
      photo_url: marker.photo_url,
      day_pass_price: marker.day_pass_price,
      week_pass_price: marker.week_pass_price,
      free_trial: marker.free_trial,
      currency: marker.currency,
      shower: marker.shower,
      google_maps_url: marker.google_maps_url,
    }));

  return NextResponse.json({ markers }, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
