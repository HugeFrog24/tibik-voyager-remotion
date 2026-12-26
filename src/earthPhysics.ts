import { GRAVITY, gravitationalForce } from "./gravity.ts";

const referenceForce = gravitationalForce(
  1,
  GRAVITY.earthMass,
  GRAVITY.earthMeanRadius,
);

/** A spherical Earth field calibrated to the requested local ground g=9.81.
 * h is height above local ground, not the scene's absolute DGM elevation.
 * Normalizing F/m at h=0 preserves exactly the editable surface-g parameter.
 * Equivalent to g(h)=g(0)[R/(R+h)]²; no extra mass-dependent fall speed. */
export const earthGravity = (
  height = 0,
  surfaceAcceleration: number = GRAVITY.earthSurfaceAcceleration,
) => {
  if (
    !Number.isFinite(height) ||
    height < 0 ||
    !Number.isFinite(surfaceAcceleration) ||
    surfaceAcceleration < 0
  )
    throw new RangeError(
      "Earth gravity requires nonnegative finite height and surface acceleration",
    );
  return (
    surfaceAcceleration *
    (gravitationalForce(
      1,
      GRAVITY.earthMass,
      GRAVITY.earthMeanRadius + height,
    ) /
      referenceForce)
  );
};

/** Constant near-ground field approximation; ballistic flight with fixed takeoff
 * and landing times. Launch speed gT/2, apex gT²/8. Stateless for frame seeking. */
export const ballisticJumpHeight = (
  elapsed: number,
  airtime: number,
  acceleration = earthGravity(),
) => {
  if (
    !Number.isFinite(elapsed) ||
    !Number.isFinite(airtime) ||
    airtime <= 0 ||
    !Number.isFinite(acceleration) ||
    acceleration < 0
  )
    throw new RangeError(
      "A jump requires finite time, positive airtime and nonnegative acceleration",
    );
  const t = Math.max(0, Math.min(airtime, elapsed));
  return 0.5 * acceleration * t * (airtime - t);
};
