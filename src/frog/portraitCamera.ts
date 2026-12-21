import { Vector3 } from "three";
import { PASS_DURATION, PLANETS_BY_PASS, POV_PASS, WIDE_PASS, defaultCameraPosition, defaultCameraTarget, isFaceCloseup, isIdentityCloseup, isSecondMacro, passIndexAt } from "./flightPath.ts";
import type { Point3 } from "./rigMath.ts";

/** Wider vertical field of view, while keeping the full wing span inside a phone frame. */
export const portraitFovAt = (seconds: number) => {
  if (isIdentityCloseup(seconds)) return 58;
  if (isSecondMacro(seconds)) return 50;
  const pass = passIndexAt(seconds);
  if (pass === POV_PASS) return 66;
  if (pass === WIDE_PASS) return 68;
  if (pass === 3 || pass === 4) return 38;
  if (pass <= 2) return 64;
  return 58;
};

export const portraitCameraTarget = (seconds: number): Point3 => {
  if (passIndexAt(seconds) !== POV_PASS) return defaultCameraTarget(seconds);
  const planet = PLANETS_BY_PASS[POV_PASS][0];
  const localSeconds = seconds - POV_PASS * PASS_DURATION;
  return [
    planet.center[0] + 1.8 * Math.sin(localSeconds * 0.72),
    planet.center[1] + 0.9 * Math.sin(localSeconds * 0.56 + 0.5),
    planet.center[2],
  ];
};

/** Reframes the existing route and orbit without changing the frog's movement. */
export const portraitCameraPosition = (seconds: number): Point3 => {
  const pass = passIndexAt(seconds);
  const baseline = defaultCameraPosition(seconds);
  if (isFaceCloseup(seconds) || pass === POV_PASS || pass === 3 || pass === 4) return baseline;
  // Hold both close flyby cameras on their own side of the route. Pulling back
  // along the changing camera-to-frog vector made them chase the receding frog
  // and created a false burst of apparent speed after each pass.
  if (pass === 0 || pass === 1) {
    return [baseline[0] + (pass === 0 ? -23.5 : 23.5), baseline[1], baseline[2]];
  }
  const target = new Vector3(...defaultCameraTarget(seconds));
  const offset = new Vector3(...baseline).sub(target);
  const baselineDistance = offset.length();
  const minimumDistance = pass <= 2 ? 27 : 28;
  const distance = Math.max(minimumDistance, baselineDistance * (pass <= 2 ? 1.15 : 1));
  offset.normalize().multiplyScalar(distance).add(target);
  return [offset.x, offset.y, offset.z];
};
