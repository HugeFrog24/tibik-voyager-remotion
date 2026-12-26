import { Euler, Quaternion, Vector3 } from "three";
import { plushSeatedSupportPoints } from "../frog/plushSeated.ts";
import { plushFinGeometry } from "../frog/plushFinGeometry.ts";
import type { FrogTargets } from "../frog/plushPose.ts";
import type { Point3 } from "../frog/rigMath.ts";
import { aulaDining, type AulaRegistration } from "./aulaLayout.ts";
import { SCHOOL_CHAIR } from "./schoolChairLayout.ts";

const support = plushSeatedSupportPoints();
const fin = (() => {
  const g = plushFinGeometry(),
    a = g.attributes.position;
  const points = Array.from({ length: a.count }, (_, i) =>
    new Vector3().fromBufferAttribute(a, i),
  );
  g.dispose();
  return points;
})();
const tuple = (p: Vector3) => p.toArray() as [number, number, number];
const quat = (q: Quaternion) => q.toArray() as [number, number, number, number];

/** Small plush occupant: seated support and palms stay fixed; short legs dangle freely. */
export const aulaDiningFrogPose = (r: AulaRegistration, seconds: number) => {
  const { tables, chairs } = aulaDining(r);
  const table = tables.find((t) => t.id === "dining-6")!;
  // North side of the nearest table: both eyes are visible from the east cross-aisle.
  const chair = chairs.find((c) => c.id === "dining-6-chair-33")!;
  const yaw = new Quaternion().setFromAxisAngle(
    new Vector3(0, 1, 0),
    chair.yaw,
  );
  const scale = 0.27 * (1 + 0.003 * Math.sin(seconds * 1.37));
  const rotation = yaw
    .clone()
    .multiply(
      new Quaternion().setFromEuler(
        new Euler(
          0.012 + 0.009 * Math.sin(seconds * 0.87),
          0,
          0.006 * Math.sin(seconds * 1.13 + 0.5),
        ),
      ),
    );
  const position = new Vector3(0, 0, 0.055)
    .applyQuaternion(yaw)
    .add(new Vector3(chair.x, 0, chair.z));
  const inChair = (p: Vector3) =>
    p
      .clone()
      .sub(new Vector3(chair.x, 0, chair.z))
      .applyQuaternion(yaw.clone().invert());
  let bottom = Infinity;
  for (const point of support) {
    const p = point
      .clone()
      .multiplyScalar(scale)
      .applyQuaternion(rotation)
      .add(position);
    const q = inChair(p);
    if (
      Math.abs(q.x) < SCHOOL_CHAIR.width / 2 &&
      Math.abs(q.z) < SCHOOL_CHAIR.seatDepth / 2
    )
      bottom = Math.min(bottom, p.y);
  }
  position.y = 0.452 - bottom;
  const inverse = rotation.clone().invert();
  const local = (p: Vector3): Point3 =>
    tuple(p.clone().sub(position).applyQuaternion(inverse).divideScalar(scale));
  const targets: FrogTargets = {};
  const handRotations: Record<string, [number, number, number, number]> = {};
  const footRotations: Record<string, [number, number, number, number]> = {};
  const hands: Vector3[] = [],
    ankles: Vector3[] = [];
  const palmRotation = yaw
    .clone()
    .multiply(new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0)));
  const palmBottom = Math.min(
    ...fin.map(
      (v) => v.clone().multiplyScalar(scale).applyQuaternion(palmRotation).y,
    ),
  );
  for (const side of [-1, 1] as const) {
    const key = side < 0 ? "left" : "right";
    const hand = new Vector3(
      side * (side < 0 ? 0.18 : 0.2),
      0.7685 - palmBottom,
      side < 0 ? 0.285 : 0.31,
    )
      .applyQuaternion(yaw)
      .add(new Vector3(chair.x, 0, chair.z));
    targets[`${key}Hand`] = local(hand);
    handRotations[key] = quat(inverse.clone().multiply(palmRotation));
    hands.push(hand);
    const phase = seconds * 0.94 + (side < 0 ? 0 : 1.7);
    const ankle = new Vector3(
      side * 0.2,
      0.3 + 0.004 * (1 - Math.cos(phase)),
      0.35 + 0.018 * Math.sin(phase),
    )
      .applyQuaternion(yaw)
      .add(new Vector3(chair.x, 0, chair.z));
    targets[`${key}Ankle`] = local(ankle);
    footRotations[key] = quat(
      inverse
        .clone()
        .multiply(yaw)
        .multiply(
          new Quaternion().setFromEuler(
            new Euler(-Math.PI / 2 + 0.25 + 0.06 * Math.sin(phase), 0, 0),
          ),
        ),
    );
    ankles.push(ankle);
  }
  return {
    position,
    rotation,
    scale,
    targets,
    handRotations,
    footRotations,
    hands,
    ankles,
    chair,
    table,
  };
};
