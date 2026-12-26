/**
 * Pure astronomical Solar Geometry & Copernicus Sentinel-1/2 Revisit Planner.
 * Zero external API calls — computes Solar Zenith, Solar Azimuth, Daylight Duration,
 * and next indicative revisit window directly from (lat, lng, timestamp).
 */

export interface SolarGeometrySnapshot {
  zenithDeg: number;
  elevationDeg: number;
  azimuthDeg: number;
  daylightHours: number;
  isDaytime: boolean;
  s1NextDays: number;
  s2NextDays: number;
  s1CycleDays: number;
  s2CycleDays: number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function computeSolarAndOverpass(
  lat: number,
  lon: number,
  now: Date = new Date()
): SolarGeometrySnapshot {
  // Day of year (1–366) in UTC
  const startOfYear = Date.UTC(now.getUTCFullYear(), 0, 0);
  const diffMs = now.getTime() - startOfYear;
  const doy = Math.floor(diffMs / 86_400_000);
  const utcHours =
    now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;

  // Fractional year (radians) — NOAA Solar Position approximation
  const gamma = ((2 * Math.PI) / 365) * (doy - 1 + (utcHours - 12) / 24);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = lat * DEG_TO_RAD;

  // True solar time (minutes) & hour angle (degrees)
  const timeOffset = eqTime + 4 * lon;
  const tst = (utcHours * 60 + timeOffset + 1440) % 1440;
  const haDeg = tst / 4 < 0 ? tst / 4 + 180 : tst / 4 - 180;
  const haRad = haDeg * DEG_TO_RAD;

  // Cosine of solar zenith angle
  const cosZenith = Math.max(
    -1,
    Math.min(1, Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad))
  );
  const zenithRad = Math.acos(cosZenith);
  const zenithDeg = zenithRad * RAD_TO_DEG;
  const elevationDeg = 90 - zenithDeg;

  // Solar azimuth angle (clockwise from North, 0–360°)
  const denom = Math.cos(latRad) * Math.sin(zenithRad);
  let azimuthDeg = 180;
  if (Math.abs(denom) > 1e-6) {
    const cosAz = Math.max(
      -1,
      Math.min(1, (Math.sin(decl) - Math.sin(latRad) * Math.cos(zenithRad)) / denom)
    );
    azimuthDeg = Math.acos(cosAz) * RAD_TO_DEG;
    if (haDeg > 0) azimuthDeg = (360 - azimuthDeg) % 360;
  }

  // Daylight duration (hours) at 90.833° refraction-adjusted zenith
  const cosHaSunrise = Math.max(
    -1,
    Math.min(
      1,
      Math.cos(90.833 * DEG_TO_RAD) / (Math.cos(latRad) * Math.cos(decl)) -
        Math.tan(latRad) * Math.tan(decl)
    )
  );
  const daylightHours = (2 * Math.acos(cosHaSunrise) * RAD_TO_DEG) / 15;

  // Indicative Copernicus Sentinel-1 (12-day) & Sentinel-2 (5-day) revisit phase
  const lonOffsetDays = Math.abs(Math.round(lon)) % 12;
  const s1NextDays = 12 - ((doy + lonOffsetDays) % 12);
  const s2NextDays = 5 - ((doy + (Math.abs(Math.round(lon)) % 5)) % 5);

  return {
    zenithDeg: Number(zenithDeg.toFixed(1)),
    elevationDeg: Number(elevationDeg.toFixed(1)),
    azimuthDeg: Number(azimuthDeg.toFixed(1)),
    daylightHours: Number(daylightHours.toFixed(2)),
    isDaytime: elevationDeg > 0,
    s1NextDays,
    s2NextDays,
    s1CycleDays: 12,
    s2CycleDays: 5,
  };
}
