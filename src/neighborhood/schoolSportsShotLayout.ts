import { Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";

/** Fixed southeast operator: a slow angular sweep from the goals to the courts. */
export const schoolSportsShotCamera = (
  data: NeighborhoodData,
  seconds: number,
) => {
  const u = Math.max(0, Math.min(1, seconds / 5));
  const pan = u ** 3 * (10 - 15 * u + 6 * u * u);
  const eye = new Vector3(115, terrainSurfaceHeight(data, 115, 38) + 32, 38);
  const direction = (x: number, z: number) =>
    new Vector3(x, terrainSurfaceHeight(data, x, z) + 0.7, z)
      .sub(eye)
      .normalize();
  const a = direction(81, 18),
    b = direction(74, -16);
  const yaw = Math.atan2(a.x, a.z) * (1 - pan) + Math.atan2(b.x, b.z) * pan;
  const pitch = Math.asin(a.y) * (1 - pan) + Math.asin(b.y) * pan;
  return {
    eye,
    target: eye
      .clone()
      .add(
        new Vector3(
          Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        ),
      ),
    fov: 64,
  };
};
