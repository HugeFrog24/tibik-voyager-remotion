import { Quaternion, Vector3 } from "three";
import type { SCHOOL_CLERESTORIES } from "./schoolRoofLayout.ts";

/** Original full-band coordinate frame, also used for cropped interior views. */
export const clerestoryFrame = (band: (typeof SCHOOL_CLERESTORIES)[number]) => {
  const a = new Vector3(...band.from),
    b = new Vector3(...band.to),
    direction = b.clone().sub(a);
  const width = direction.length(),
    axis = direction.clone().normalize();
  const center = a.clone().add(b).multiplyScalar(0.5);
  center.y += band.height / 2;
  center.z += band.outward * 0.045;
  const quaternion = new Quaternion().setFromUnitVectors(
    new Vector3(1, 0, 0),
    axis,
  );
  return { width, axis, center, quaternion, count: Math.round(width / 0.82) };
};
