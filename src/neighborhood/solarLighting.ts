import { getPosition } from "suncalc";

/** SunCalc 2 angles: degrees clockwise from north; this scene has X east, -Z north. */
export const solarLighting = (date: Date, lat: number, lon: number, gridConvergence = 0) => {
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(lat) || Math.abs(lat) > 90
    || !Number.isFinite(lon) || Math.abs(lon) > 180 || !Number.isFinite(gridConvergence)) throw new Error("Invalid solar observation time or location.");
  const { azimuth, altitude } = getPosition(date, lat, lon);
  // Astronomical bearings refer to true north; the DOP/LoD2 axes use UTM grid north.
  const az = (azimuth - gridConvergence) * Math.PI / 180, alt = altitude * Math.PI / 180;
  const direction: [number, number, number] = [Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)];
  const daylight = Math.max(0, Math.min(1, (altitude + 6) / 16));
  return { azimuth, altitude, direction, daylight,
    directIntensity: altitude > 0 ? 2.6 * Math.sqrt(Math.sin(alt)) : 0,
    hemisphereIntensity: 0.035 + daylight * 2.165,
    warm: Math.max(0, Math.min(1, altitude / 12)) };
};
