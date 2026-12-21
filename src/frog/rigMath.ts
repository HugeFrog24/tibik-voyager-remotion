import { Vector3 } from "three";

export type Point3 = readonly [number, number, number];

export const FROG_ANATOMY = {
  arm: { upper: 0.82, forearm: 0.77 },
  leg: { thigh: 0.88, shin: 0.86 },
  shoulderX: 0.73,
  hipX: 0.56,
  eyeX: 0.83,
} as const;

const vector = (point: Point3) => new Vector3(...point);
const point = (v: Vector3): Point3 => [v.x, v.y, v.z];

/** Fixed-length two-bone IK. The bend hint keeps elbows and knees on the
 * anatomically expected side, while unreachable targets are clamped. */
export const solveTwoBone = (
  root: Point3,
  target: Point3,
  upperLength: number,
  lowerLength: number,
  bendHint: Point3,
): { joint: Point3; end: Point3 } => {
  const a = vector(root);
  const delta = vector(target).sub(a);
  const distance = Math.max(0.0001, delta.length());
  const reach = Math.min(
    upperLength + lowerLength - 0.0001,
    Math.max(Math.abs(upperLength - lowerLength) + 0.0001, distance),
  );
  const direction = delta.normalize();
  const end = a.clone().addScaledVector(direction, reach);
  const along =
    (upperLength ** 2 - lowerLength ** 2 + reach ** 2) / (2 * reach);
  const height = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
  const bend = vector(bendHint).sub(a);
  bend.addScaledVector(direction, -bend.dot(direction));
  if (bend.lengthSq() < 0.0001) bend.set(0, 0, 1);
  bend.normalize();
  const joint = a.clone().addScaledVector(direction, along).addScaledVector(bend, height);
  return { joint: point(joint), end: point(end) };
};

/** Closed-form damped spring: same pose at a given time at any output FPS. */
export const springOffset = (
  seconds: number,
  displacement: number,
  stiffness: number,
  mass: number,
  dampingRatio: number,
) => {
  const omega = Math.sqrt(Math.max(0.001, stiffness / mass));
  const damping = Math.min(0.99, Math.max(0, dampingRatio));
  const damped = omega * Math.sqrt(1 - damping * damping);
  return displacement * Math.exp(-damping * omega * seconds) * Math.cos(damped * seconds);
};
