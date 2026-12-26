import { Color } from "three";
import { solarLighting } from "./solarLighting.ts";

const smooth = (low: number, high: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
};

/** Interpreted fair-weather radiance, evaluated absolutely; never an accumulated clock. */
export const atmosphereState = (
  date: Date,
  lat: number,
  lon: number,
  gridConvergence = 0,
) => {
  const sun = solarLighting(date, lat, lon, gridConvergence);
  const highSun = smooth(0, 25, sun.altitude);
  const daylight = smooth(-8, 6, sun.altitude);
  const sunColor = new Color("#ff802b").lerp(new Color("#fffaf3"), highSun);
  return {
    ...sun,
    sunColor,
    horizonWarmth: 1 - highSun,
    daylight,
    // Small fill only: the filtered scattering sky supplies most indirect light.
    fillIntensity: 0.008 + daylight * 0.22,
    environmentIntensity: 0.18,
    // Clear-air contrast keeps translucent cloud edges readable against the sky.
    skyRadiance: (0.38 + (1 - highSun) * 0.35) * 0.35,
    // Explicit photographic exposure curve; no adaptation/history from earlier frames.
    exposure: 0.9 + 2.2 * (1 - highSun) * smooth(-10, 0, sun.altitude),
    diskIntensity: 1.6 + highSun * 8,
    // Stable origin keeps shader floats small and is independent of shot start/FPS.
    cloudSeconds: (date.getTime() - Date.UTC(2026, 0, 1)) / 1000,
    key: `${date.getTime()}:${lat}:${lon}:${gridConvergence}`,
  };
};

export type AtmosphereState = ReturnType<typeof atmosphereState>;
