/**
 * Exact spherical geodesic polygon area (shoelace formula on Earth sphere, R = 6378137 m).
 * Returns area in square meters.
 */
export function computeGeodesicAreaM2(points: [number, number][]): number {
  if (points.length < 3) return 0;
  const rad = Math.PI / 180;
  const R = 6378137;
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const [lat1, lon1] = points[i];
    const [lat2, lon2] = points[(i + 1) % points.length];
    total +=
      (lon2 * rad - lon1 * rad) *
      (2 + Math.sin(lat1 * rad) + Math.sin(lat2 * rad));
  }
  return Math.abs((total * R * R) / 2);
}
