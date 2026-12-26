import { Vector3 } from "three";
import type { GymRegistration } from "./schoolGymLayout.ts";

/** Fixed operator in the clear southeast corner: north basket/court to west
 * climbing fixtures. Only the look direction changes during the six-second cut. */
export const schoolGymShotCamera = (r: GymRegistration, seconds: number) => {
  const u = Math.max(0, Math.min(1, (seconds - 0.4) / 5)),
    pan = u * u * u * (u * (u * 6 - 15) + 10),
    eye = new Vector3(r.width - 0.95, 1.72, r.length - 2),
    north = new Vector3(r.width / 2, 2.8, 0.7).sub(eye).normalize(),
    west = new Vector3(0.2, 3.0, r.length / 2).sub(eye).normalize(),
    yaw =
      Math.atan2(north.x, north.z) * (1 - pan) +
      Math.atan2(west.x, west.z) * pan,
    pitch = Math.asin(north.y) * (1 - pan) + Math.asin(west.y) * pan;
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
    fov: 74,
  };
};
