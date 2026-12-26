import { Vector3 } from "three";
import {
  aulaDining,
  aulaStageCenter,
  type AulaRegistration,
} from "./aulaLayout.ts";

/** A held camera leans close beside Tibik's cheek, above the adjacent furniture.
 * Preserve the original angular pan, pitch and wide lens exactly. */
export const schoolAulaShotCamera = (r: AulaRegistration, seconds: number) => {
  const t = Math.max(0, Math.min(8, seconds)),
    u = Math.max(0, Math.min(1, (t - 1) / 5.5)),
    pan = u * u * u * (u * (u * 6 - 15) + 10),
    referenceEye = new Vector3(r.width - 0.65, 1.75, 7.25),
    chair = aulaDining(r).chairs.find((c) => c.id === "dining-6-chair-33")!,
    eye = new Vector3(chair.x + 1.05, 1.5, chair.z + 0.68),
    dining = new Vector3(r.width * 0.36, 1.1, 3.9)
      .sub(referenceEye)
      .normalize(),
    stage = new Vector3(aulaStageCenter(r), 1.95, 16.75)
      .sub(referenceEye)
      .normalize(),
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
    eye: [r.width - 1.0, r.balcony + 1.62, 0.76],
    target: [aulaStageCenter(r) - 0.55 + 1.1 * pan, 2.05, 16.75],
    fov: 60,
  } as const;
};
