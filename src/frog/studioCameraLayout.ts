import type { Point3 } from "./rigMath";

export type StudioCameraDesign = "broadcast" | "cinema" | "remote";

/** Forward-facing camera fixed to the frog's left shoulder/chest, clear of the dish. */
export const STUDIO_CAMERA_CENTER: Point3 = [-2.18, 0.48, 1.12];
export const STUDIO_CAMERA_SCALE = 1.25;
export const STUDIO_CAMERA_BOUND_RADIUS = 2.20;
/** Image plane just ahead of the common lens hood, in craft-local coordinates. */
export const STUDIO_CAMERA_LENS_VIEW: Point3 = [
  STUDIO_CAMERA_CENTER[0],
  STUDIO_CAMERA_CENTER[1],
  STUDIO_CAMERA_CENTER[2] + STUDIO_CAMERA_SCALE * 1.27,
];
