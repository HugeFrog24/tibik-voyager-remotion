import { Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";

/** Straight west-to-east flight above the south yard, with a fixed east-facing oblique view. */
export const schoolCourtyardShotCamera = (
  data: NeighborhoodData,
  seconds: number,
) => {
  const u = Math.max(0, Math.min(1, seconds / 5));
  const x = -50 + 76 * u;
  const datum = terrainSurfaceHeight(data, 0, 27);
  return {
    eye: new Vector3(x, datum + 37, 34),
    target: new Vector3(x + 45, datum + 0.6, 34),
    fov: 78,
  };
};
