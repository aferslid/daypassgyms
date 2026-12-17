// Validate the requested map viewport before it can reach the database.
// Leaflet can emit longitudes outside [-180, 180] when crossing the dateline.
export type MapViewport = {
  south: number;
  north: number;
  zoom: number;
  longitudeRanges: Array<{ west: number; east: number }>;
  limit: number;
};

const MERCATOR_MAX_LAT = 85.05112878;
const MAX_DETAIL_SPAN = 8;
const MAX_DETAIL_MARKERS = 500;
const MAX_CLUSTER_MARKERS = 1000;

function readNumber(params: URLSearchParams, name: string) {
  const raw = params.get(name);
  return raw === null || raw.trim() === "" ? NaN : Number(raw);
}

function wrapLongitude(lng: number) {
  return ((lng + 180) % 360 + 360) % 360 - 180;
}

export function parseMapViewport(params: URLSearchParams): MapViewport | null {
  const southRaw = readNumber(params, "south");
  const northRaw = readNumber(params, "north");
  const westRaw = readNumber(params, "west");
  const eastRaw = readNumber(params, "east");
  const zoom = readNumber(params, "zoom");

  if (![southRaw, northRaw, westRaw, eastRaw, zoom].every(Number.isFinite) ||
      !Number.isInteger(zoom) || zoom < 0 || zoom > 22 ||
      southRaw >= northRaw || eastRaw <= westRaw ||
      Math.abs(southRaw) > 90 || Math.abs(northRaw) > 90 ||
      Math.abs(westRaw) > 100000 || Math.abs(eastRaw) > 100000) return null;

  const south = Math.max(-MERCATOR_MAX_LAT, southRaw);
  const north = Math.min(MERCATOR_MAX_LAT, northRaw);
  const width = eastRaw - westRaw;
  if (south >= north) return null;

  // Detailed markers must have a geographically plausible viewport, even if a
  // caller lies about the zoom level. A world request can only return clusters.
  if (zoom >= 11 && (width > MAX_DETAIL_SPAN || north - south > MAX_DETAIL_SPAN)) {
    return null;
  }

  let longitudeRanges: MapViewport["longitudeRanges"];
  if (width >= 360) {
    longitudeRanges = [{ west: -180, east: 180 }];
  } else {
    const west = wrapLongitude(westRaw);
    const east = west + width;
    longitudeRanges = east <= 180
      ? [{ west, east }]
      : [{ west, east: 180 }, { west: -180, east: east - 360 }];
  }

  return {
    south,
    north,
    zoom,
    longitudeRanges,
    limit: zoom >= 11 ? MAX_DETAIL_MARKERS : MAX_CLUSTER_MARKERS,
  };
}
