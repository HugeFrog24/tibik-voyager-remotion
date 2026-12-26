import { CylinderGeometry, Matrix4, Quaternion, Vector3 } from "three";
import type { CapeStudentHands } from "./capeStudentRig.ts";
import { SCHOOL_DRUM_HITS, schoolDrumDance } from "../schoolDrumBeats.ts";

/** Large hand drum, held diagonally across the left side of the torso. */
export const COURTYARD_DRUM = {
  center: new Vector3(-0.16, 0.65, 0.32),
  axis: new Vector3(0.91, 0.4, 0.1).normalize(),
  radius: 0.145,
  length: 0.56,
  hits: SCHOOL_DRUM_HITS,
};
const c = COURTYARD_DRUM;
export const courtyardDrumHeadGeometry = () =>
  new CylinderGeometry(c.radius - 0.008, c.radius - 0.008, 0.012, 48);
/** Fixed end diameters with a smooth 27% reduction at the waist. */
export const courtyardDrumRadius = (along: number) =>
  c.radius * (0.73 + 0.27 * ((2 * along) / c.length) ** 2);
const orientation = (normal: Vector3, along: Vector3) => {
  const y = along
    .clone()
    .addScaledVector(normal, -along.dot(normal))
    .normalize();
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(y.clone().cross(normal).normalize(), y, normal),
  );
};
const handPose = (
  center: Vector3,
  normal: Vector3,
  along: Vector3,
  bendHint: [number, number, number],
) => ({
  center: center.toArray() as [number, number, number],
  rotation: orientation(normal, along).toArray() as [
    number,
    number,
    number,
    number,
  ],
  bendHint,
});
export const courtyardDrumPose = (seconds: number) => {
  const t = Math.max(0, Math.min(4, seconds));
  const last = c.hits.filter((hit) => hit <= t).at(-1);
  const next = c.hits.find((hit) => hit > t) ?? 4.3;
  const begin = last === undefined ? -0.35 : last + 0.055;
  const phase = Math.max(0, Math.min(1, (t - begin) / (next - begin)));
  const lift = 0.085 * Math.sin(Math.PI * phase) ** 2;
  const head = c.center.clone().addScaledVector(c.axis, c.length / 2 + 0.006);
  const strike = head.clone().addScaledVector(c.axis, 0.025 + lift);
  const supportNormal = new Vector3(-0.4, 0.91, 0)
    .normalize()
    .applyAxisAngle(c.axis, 0.25);
  // Cradle the waist from the outside, with the forearm wrapping across the barrel.
  const supportAlong = 0;
  const slope = (c.radius * 0.27 * 8 * supportAlong) / c.length ** 2;
  const surfaceNormal = supportNormal
    .clone()
    .addScaledVector(c.axis, -slope)
    .normalize();
  const cradle = c.center
    .clone()
    .addScaledVector(c.axis, supportAlong)
    .addScaledVector(
      supportNormal,
      (courtyardDrumRadius(supportAlong - 0.0125) +
        courtyardDrumRadius(supportAlong + 0.0125)) /
        2 +
        0.006,
    )
    .addScaledVector(surfaceNormal, 0.027);
  const hands: CapeStudentHands = {
    left: handPose(
      cradle,
      surfaceNormal.clone().negate(),
      supportNormal.clone().cross(c.axis),
      [-0.45, 0.86, 0.2],
    ),
    right: handPose(
      strike,
      c.axis.clone().negate(),
      new Vector3(0, 1, 0),
      [0.42, 0.8, 0.12],
    ),
  };
  const dance = schoolDrumDance(t);
  const carryRotation = new Quaternion().setFromAxisAngle(
    new Vector3(0, 0, 1),
    dance.hipRoll,
  );
  const pivot = new Vector3(0, 0.55, 0);
  const carryPosition = pivot
    .clone()
    .add(new Vector3(...dance.hipOffset))
    .sub(pivot.clone().applyQuaternion(carryRotation));
  for (const hand of Object.values(hands)) {
    hand.center = new Vector3(...hand.center)
      .applyQuaternion(carryRotation)
      .add(carryPosition)
      .toArray() as [number, number, number];
    hand.bendHint = new Vector3(...hand.bendHint)
      .applyQuaternion(carryRotation)
      .add(carryPosition)
      .toArray() as [number, number, number];
    hand.rotation = carryRotation
      .clone()
      .multiply(new Quaternion(...hand.rotation))
      .toArray() as [number, number, number, number];
  }
  return {
    hands,
    lift,
    head,
    cradle,
    strike,
    dance,
    carryRotation,
    carryPosition,
  };
};
