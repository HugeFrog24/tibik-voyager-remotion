import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";
import { smoothstep } from "../easing.ts";
import type { Point3 } from "./rigMath.ts";

/** Original padded limb mesh, shared with geometric contact regression checks. */
export const plushLimbGeometry = (
  root: Point3,
  joint: Point3,
  end: Point3,
  radius: number,
) => {
  const curve = new CatmullRomCurve3([
    new Vector3(...root),
    new Vector3(...joint),
    new Vector3(...end),
  ]);
  const segments = 42,
    sides = 16;
  const tube = new TubeGeometry(curve, segments, radius, sides, false);
  const positions = tube.attributes.position,
    point = new Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    const t = ring / segments,
      center = curve.getPointAt(t);
    const taper = 1 - 0.63 * smoothstep(0.48, 1, t);
    for (let side = 0; side <= sides; side++) {
      const index = ring * (sides + 1) + side;
      point
        .fromBufferAttribute(positions, index)
        .sub(center)
        .multiplyScalar(taper)
        .add(center);
      positions.setXYZ(index, point.x, point.y, point.z);
    }
  }
  positions.needsUpdate = true;
  tube.computeVertexNormals();
  return tube;
};
