import { CylinderGeometry, Matrix4, Quaternion, Vector3 } from "three";
import type { CapeStudentHands } from "./capeStudentRig.ts";
import { SCHOOL_DRUM_HITS, schoolDrumDance } from "../schoolDrumBeats.ts";

const axis = new Vector3(0.91, 0.4, 0.1).normalize();
const clampRadial = new Vector3(-0.15, 0.45, -0.88)
  .projectOnPlane(axis)
  .normalize();
const clampElbow = new Vector3(-0.17, 0.865, 0).addScaledVector(
  new Vector3(-0.58, -0.65, 0.5).normalize(),
  0.2,
);
const clampAlong = -0.14;
const barrelRadius = (along: number) =>
  0.145 * (0.55 + 0.45 * Math.abs((2 * along) / 0.56));
const clampBand =
  (barrelRadius(clampAlong - 0.0125) + barrelRadius(clampAlong + 0.0125)) / 2 +
  0.006;
/** The inner elbow clamps a gold-band section under the upper arm. The forearm
 * lies along the barrel, with a lightly flexed, relaxed hand resting farther on. */
export const COURTYARD_DRUM = {
  center: clampElbow
    .clone()
    .addScaledVector(axis, -clampAlong)
    .addScaledVector(clampRadial, -clampBand - 0.03899),
  axis,
  radius: 0.145,
  length: 0.56,
  hits: SCHOOL_DRUM_HITS,
};
const c = COURTYARD_DRUM;
export const courtyardDrumHeadGeometry = () =>
  new CylinderGeometry(c.radius - 0.008, c.radius - 0.008, 0.012, 48);
/** Fixed end/waist diameters, with straight conical halves meeting at the ring. */
export const courtyardDrumRadius = barrelRadius;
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
  // Keep the 55ms contact hold, beat boundaries and midpoint apex. A normalized
  // sigmoid concentrates each half-stroke into a sharp, smooth jolt, without
  // changing either endpoint or advancing/retarding a single authored impact.
  const half = phase <= 0.5 ? phase * 2 : (1 - phase) * 2;
  const edge = Math.tanh(5);
  const windup = (Math.tanh(10 * (half - 0.5)) + edge) / (2 * edge);
  const lift = 0.3 * windup;
  const head = c.center.clone().addScaledVector(c.axis, c.length / 2 + 0.006);
  // Open the striking arm above and outside the shoulder, then return to the
  // same padded drumhead contact at each authored boom.
  const strike = head
    .clone()
    .addScaledVector(c.axis, 0.025)
    .lerp(new Vector3(0.38, 1.08, 0.12), windup);
  const wrist = clampElbow
    .clone()
    .addScaledVector(
      c.axis.clone().addScaledVector(clampRadial, -0.065).normalize(),
      0.19,
    );
  const handUp = c.axis
    .clone()
    .negate()
    .addScaledVector(clampRadial, 0.145)
    .normalize();
  const handNormal = clampRadial
    .clone()
    .negate()
    .projectOnPlane(handUp)
    .normalize();
  const supportRotation = orientation(handNormal, handUp);
  const cradle = wrist
    .clone()
    .add(new Vector3(0, -0.035, 0).applyQuaternion(supportRotation));
  const hands: CapeStudentHands = {
    left: {
      center: cradle.toArray() as [number, number, number],
      rotation: supportRotation.toArray() as [number, number, number, number],
      bendHint: clampElbow.toArray() as [number, number, number],
      elbow: clampElbow.toArray() as [number, number, number],
    },
    right: handPose(strike, c.axis.clone().negate(), new Vector3(0, 1, 0), [
      0.42,
      0.8 + 0.22 * windup,
      0.12,
    ]),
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
    if (hand.elbow)
      hand.elbow = new Vector3(...hand.elbow)
        .applyQuaternion(carryRotation)
        .add(carryPosition)
        .toArray() as [number, number, number];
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
