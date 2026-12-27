/**
 * Exact spherical geodesic geometry helpers (WGS84 mean radius R = 6378137 m).
 */

const EARTH_RADIUS_M = 6378137;
const DEG_TO_RAD = Math.PI / 180;

/**
 * Exact spherical geodesic polygon area (shoelace formula on Earth sphere).
 * Returns area in square meters.
 */
export function computeGeodesicAreaM2(points: [number, number][]): number {
  if (points.length < 3) return 0;
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const [lat1, lon1] = points[i];
    const [lat2, lon2] = points[(i + 1) % points.length];
    total +=
      (lon2 * DEG_TO_RAD - lon1 * DEG_TO_RAD) *
      (2 + Math.sin(lat1 * DEG_TO_RAD) + Math.sin(lat2 * DEG_TO_RAD));
  }
  return Math.abs((total * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
}

/**
 * Spherical Haversine distance between two [lat, lon] points in meters.
 */
export function haversineDistanceM(
  a: [number, number],
  b: [number, number]
): number {
  const dLat = (b[0] - a[0]) * DEG_TO_RAD;
  const dLon = (b[1] - a[1]) * DEG_TO_RAD;
  const lat1 = a[0] * DEG_TO_RAD;
  const lat2 = b[0] * DEG_TO_RAD;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Total closed-ring geodesic perimeter in meters.
 */
export function computeGeodesicPerimeterM(points: [number, number][]): number {
  if (points.length < 2) return 0;
  let total = 0;
  const segCount = points.length >= 3 ? points.length : points.length - 1;
  for (let i = 0; i < segCount; i++) {
    total += haversineDistanceM(points[i], points[(i + 1) % points.length]);
  }
  return total;
}

/**
 * Planar area-weighted centroid (fallback to vertex mean for <3 pts or degenerate polygons).
 */
export function computePolygonCentroid(
  points: [number, number][]
): { lat: number; lon: number } | null {
  if (points.length === 0) return null;
  if (points.length < 3) {
    const sum = points.reduce((acc, [lat, lon]) => [acc[0] + lat, acc[1] + lon], [0, 0]);
    return { lat: sum[0] / points.length, lon: sum[1] / points.length };
  }

  let twiceArea = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i++) {
    const [y1, x1] = points[i];
    const [y2, x2] = points[(i + 1) % points.length];
    const cross = x1 * y2 - x2 * y1;
    twiceArea += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  }

  if (Math.abs(twiceArea) < 1e-12) {
    const sum = points.reduce((acc, [lat, lon]) => [acc[0] + lat, acc[1] + lon], [0, 0]);
    return { lat: sum[0] / points.length, lon: sum[1] / points.length };
  }

  return { lat: cy / (3 * twiceArea), lon: cx / (3 * twiceArea) };
}

/**
 * Converts irrigation water deficit depth (mm) over an area (ha)
 * into exact cubic meters (m³) and Lakh Litres (1 Lakh L = 100 m³).
 * Note: 1 mm over 1 ha = 10 m³ = 10,000 L = 0.1 Lakh L.
 */
export function computeIrrigationVolume(
  deficitMm: number,
  areaHa: number
): { cubicMeters: number; lakhLitres: number } {
  const safeDepth = Math.max(0, deficitMm);
  const safeHa = Math.max(0, areaHa);
  const cubicMeters = safeDepth * safeHa * 10;
  const lakhLitres = cubicMeters / 100;
  return {
    cubicMeters: Math.round(cubicMeters),
    lakhLitres: Number(lakhLitres.toFixed(2)),
  };
}
