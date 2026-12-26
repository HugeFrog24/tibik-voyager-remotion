import { SphereGeometry, Vector3 } from "three";
import type { Point3 } from "./rigMath.ts";

/** Shared seated thigh pads; standing/Voyager geometry is unchanged. */
export const seatedThigh = (side: -1 | 1) => ({
  position: [side * 0.64, -0.83, 0.38] as Point3,
  scale: [0.47, 0.36, 0.63] as Point3,
});

export const softenFleeceGeometry = (shape: SphereGeometry) => {
  const points = shape.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i);
    const wobble =
      1 + 0.025 * Math.sin(6.5 * x + 3 * y) + 0.018 * Math.sin(11 * y - 4 * z);
    points.setXYZ(i, x * wobble, y * (1 + 0.015 * Math.sin(5 * x)), z * wobble);
  }
  points.needsUpdate = true;
  shape.computeVertexNormals();
};

/** Samples the very same torso and softened thigh buffers rendered by the rig. */
export const plushSeatedSupportPoints = () => {
  const cloud: Vector3[] = [];
  for (const part of ["torso", -1, 1] as const) {
    const g = new SphereGeometry(1, 64, 48);
    if (part !== "torso") softenFleeceGeometry(g);
    const p = g.attributes.position;
    const thigh = part === "torso" ? null : seatedThigh(part);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      cloud.push(
        thigh
          ? new Vector3(
              x * thigh.scale[0] + thigh.position[0],
              y * thigh.scale[1] + thigh.position[1],
              z * thigh.scale[2] + thigh.position[2],
            )
          : new Vector3(
              x * (1 - 0.19 * y) * 1.11,
              y * 1.29 + 0.19,
              z * (1 - 0.1 * y) * 0.73 - 0.1,
            ),
      );
    }
    g.dispose();
  }
  return cloud;
};
