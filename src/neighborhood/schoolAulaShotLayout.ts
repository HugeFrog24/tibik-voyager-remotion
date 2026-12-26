import { Vector3 } from "three";
import { aulaStageCenter, type AulaRegistration } from "./aulaLayout.ts";

/** Fixed operator in the clear east cross-aisle. A wide lens surveys the dining
 * area, sweeps across the audience, then settles on the performance stage. */
export const schoolAulaShotCamera = (r: AulaRegistration, seconds: number) => {
  const t = Math.max(0, Math.min(8, seconds)),
    u = Math.max(0, Math.min(1, (t - 1) / 5.5)),
    pan = u * u * u * (u * (u * 6 - 15) + 10),
    eye = new Vector3(r.width - 0.65, 1.75, 7.25),
    dining = new Vector3(r.width * 0.36, 1.1, 3.9).sub(eye).normalize(),
    stage = new Vector3(aulaStageCenter(r), 1.95, 16.75).sub(eye).normalize(),
    // Interpolate azimuth rather than target coordinates to keep angular speed
    // controlled while subjects lie at very different distances.
    yaw =
      Math.atan2(dining.x, dining.z) * (1 - pan) +
      Math.atan2(stage.x, stage.z) * pan,
    pitch = Math.asin(dining.y) * (1 - pan) + Math.asin(stage.y) * pan;
  return {
    eye: eye.toArray(),
    target: eye
      .add(
        new Vector3(
          Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        ),
      )
      .toArray(),
    fov: 84,
  };
};

/** Standing operator behind the existing north balcony rail, looking over it.
 * A small angular sweep keeps the stage readable throughout the four-second cut. */
export const schoolAulaBalconyCamera = (
  r: AulaRegistration,
  seconds: number,
) => {
  const u = Math.max(0, Math.min(1, seconds / 4)),
    pan = u * u * u * (u * (u * 6 - 15) + 10);
  return {
    eye: [r.width * 0.6, r.balcony + 1.62, 0.76],
    target: [aulaStageCenter(r) - 0.55 + 1.1 * pan, 2.05, 16.75],
    fov: 56,
  } as const;
};
