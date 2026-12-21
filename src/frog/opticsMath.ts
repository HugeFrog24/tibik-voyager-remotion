import { Mesh, Raycaster, Vector3 } from "three";
import type { Point3 } from "./rigMath.ts";

/** Directions point from the reflecting surface toward the light. */
export type OpticalSource =
  | { kind: "directional"; direction: Point3; color: string; strength: number }
  | { kind: "star"; position: Point3; radius?: number; color: string; strength: number };

export const directionToOpticalSource = (source: OpticalSource, point: Vector3) =>
  source.kind === "directional"
    ? new Vector3(...source.direction).normalize()
    : new Vector3(...source.position).sub(point).normalize();

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (start: number, end: number, value: number) => {
  const t = clamp01((value - start) / (end - start));
  return t * t * (3 - 2 * t);
};

export const specularGlintStrength = (normal: Vector3, toLight: Vector3, toCamera: Vector3) => {
  const lit = normal.dot(toLight);
  const facing = normal.dot(toCamera);
  if (lit <= 0 || facing <= 0) return 0;
  const reflected = normal.clone().multiplyScalar(2 * lit).sub(toLight);
  return smoothstep(0.78, 0.97, reflected.dot(toCamera))
    * smoothstep(0.06, 0.32, lit)
    * smoothstep(0.06, 0.32, facing);
};

/** Tests a finite camera or light segment against opaque scene geometry. */
export const clearOpticalRay = (raycaster: Raycaster, from: Vector3, toward: Vector3, length: number, blockers: Mesh[]) => {
  raycaster.set(from, toward);
  raycaster.far = length;
  return raycaster.intersectObjects(blockers, false).length === 0;
};
