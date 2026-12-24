import { Vector3 } from "three";
import { SCHOOL_NORTH } from "./schoolNorthLayout.ts";
import { SCHOOL_HALL_ROOFS } from "./schoolRoofLayout.ts";

/** User confirms Aula, service and both hallways share the entrance-level floor. */
export const SCHOOL_MAIN_FLOOR =
  SCHOOL_NORTH.origin[1] + SCHOOL_NORTH.stairRise;
const [a, b, , d] = SCHOOL_HALL_ROOFS[0].corners;
const south = new Vector3(d[0] - a[0], 0, d[2] - a[2]).normalize();
const east = new Vector3(south.z, 0, -south.x);
const span = new Vector3(b[0] - a[0], 0, b[2] - a[2]).dot(east);
const hallAxis = new Vector3(1, 0, 0).applyAxisAngle(
  new Vector3(0, 1, 0),
  SCHOOL_NORTH.yaw,
);
const hallAtGuide = new Vector3(0, 0, 9.1)
  .applyAxisAngle(new Vector3(0, 1, 0), SCHOOL_NORTH.yaw)
  .add(new Vector3(...SCHOOL_NORTH.origin));
export const NORTH_SERVICE_END_X =
  (span -
    0.32 -
    hallAtGuide
      .clone()
      .sub(new Vector3(...a))
      .dot(east)) /
  hallAxis.dot(east);
const end = hallAtGuide.addScaledVector(hallAxis, NORTH_SERVICE_END_X);
export const SERVICE_DOOR_AULA_Z =
  end
    .clone()
    .sub(new Vector3(...a))
    .dot(south) - 0.2;
/** The user's marked end door fixes the viewing direction of the photo-derived flur. */
const NORTH_REFERENCE_MIRROR = NORTH_SERVICE_END_X + 35.75;
export const northReferenceX = (x: number) => NORTH_REFERENCE_MIRROR - x;
