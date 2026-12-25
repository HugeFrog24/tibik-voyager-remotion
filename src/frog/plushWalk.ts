import { Curve, Euler, Quaternion, Vector3 } from "three";
import { plushFootPoints } from "./plushFinGeometry.ts";
import { FROG_ANATOMY, type Point3 } from "./rigMath.ts";

type Ground = (x: number, z: number) => number;
type Side = -1 | 1;
export type PlushWalkSettings = {
  scale: number;
  start: number;
  end: number;
  steps: number;
};
type Plant = { ankle: Vector3; yaw: number; on: number; off: number };
export type PlushWalkPlan = {
  settings: PlushWalkSettings;
  ground: Ground;
  path: Curve<Vector3>;
  plants: Record<"left" | "right", Plant[]>;
};
const up = new Vector3(0, 1, 0);
const clamp = (u: number) => Math.max(0, Math.min(1, u));
const ease = (u: number) => {
  const v = clamp(u);
  return v * v * v * (10 + v * (-15 + 6 * v));
};
const angle = (a: number, b: number, u: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;

const supportHeight = (
  ground: Ground,
  x: number,
  z: number,
  points: Vector3[],
) => {
  let height = -Infinity;
  for (const p of points)
    height = Math.max(height, ground(x + p.x, z + p.z) - p.y);
  return height;
};

/** C2 acceleration/deceleration with a constant-speed middle. Distance, not the
 * Bézier parameter, drives travel; cadence cannot surge on a curved section. */
export const plushWalkRoot = (
  path: Curve<Vector3>,
  settings: PlushWalkSettings,
  t: number,
) => {
  const duration = settings.end - settings.start;
  const ramp = Math.min(1.15, duration / 5);
  const elapsed = Math.max(0, Math.min(duration, t - settings.start));
  const rampDistance = (s: number) =>
    (s - (ramp / Math.PI) * Math.sin((Math.PI * s) / ramp)) / 2;
  const total = duration - ramp;
  const distance =
    elapsed < ramp
      ? rampDistance(elapsed)
      : elapsed > duration - ramp
        ? total - rampDistance(duration - elapsed)
        : elapsed - ramp / 2;
  const u = clamp(distance / total);
  const position = path.getPointAt(u);
  const tangent = path.getTangentAt(u);
  return { position, yaw: Math.atan2(tangent.x, tangent.z), u };
};

/** Shot-sized plan, built once. Each stance has one immutable world-space anchor.
 * Deliberately omits Papiertonne's stairs, gripping, fall and tucked-arm systems. */
export const planPlushWalk = (
  path: Curve<Vector3>,
  ground: Ground,
  settings: PlushWalkSettings,
): PlushWalkPlan => {
  if (
    !(
      settings.scale > 0 &&
      settings.end > settings.start &&
      settings.steps >= 4 &&
      settings.steps % 2 === 0
    )
  )
    throw new Error(
      "A plush walk needs a positive scale/span and an even step count >= 4",
    );
  path.arcLengthDivisions = 2048;
  path.updateArcLengths();
  const interval = (settings.end - settings.start) / settings.steps;
  const swing = interval * 0.82; // 59% stance: a real double-support overlap.
  const plants = { left: [] as Plant[], right: [] as Plant[] };
  for (const side of [-1, 1] as const) {
    const own = plants[side === -1 ? "left" : "right"];
    const anchor = (when: number, on: number, off: number) => {
      const root = plushWalkRoot(path, settings, when);
      const yaw = root.yaw - side * 0.075;
      const ankle = root.position
        .clone()
        .add(
          new Vector3(
            side * 0.93 * settings.scale,
            0,
            0.12 * settings.scale,
          ).applyAxisAngle(up, root.yaw),
        );
      ankle.y = supportHeight(
        ground,
        ankle.x,
        ankle.z,
        plushFootPoints(settings.scale, yaw),
      );
      return { ankle, yaw, on, off };
    };
    const first = settings.start + (side === -1 ? 0 : interval);
    own.push(anchor(settings.start, -Infinity, first));
    for (let index = side === -1 ? 0 : 1; index < settings.steps; index += 2) {
      const lift = settings.start + index * interval;
      const on = lift + swing;
      const last = index >= settings.steps - 2;
      const off = last ? Infinity : lift + interval * 2;
      own.push(anchor(last ? settings.end : on + (off - on) * 0.45, on, off));
    }
  }
  return { path, ground, settings, plants };
};

const footAt = (plan: PlushWalkPlan, side: Side, t: number) => {
  const own = plan.plants[side === -1 ? "left" : "right"];
  const index = own.findIndex((p) => t <= p.off);
  const next = own[Math.max(0, index)];
  if (t >= next.on)
    return {
      ankle: next.ankle.clone(),
      yaw: next.yaw,
      pitch: 0,
      planted: true,
      plant: Math.max(0, index),
    };
  const previous = own[index - 1];
  const u = clamp((t - previous.off) / (next.on - previous.off));
  const weight = ease(u);
  const ankle = previous.ankle.clone().lerp(next.ankle, weight);
  const yaw = angle(previous.yaw, next.yaw, weight);
  const pitch = -0.1 * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u) ** 2;
  const lift = plan.settings.scale * 0.34 * 64 * u ** 3 * (1 - u) ** 3;
  // C2 touchdown; terrain clearance includes the entire broad toe fan.
  ankle.y =
    Math.max(
      ankle.y,
      supportHeight(
        plan.ground,
        ankle.x,
        ankle.z,
        plushFootPoints(plan.settings.scale, yaw, pitch),
      ),
    ) + lift;
  return { ankle, yaw, pitch, planted: false, plant: index };
};

export const plushWalkPose = (plan: PlushWalkPlan, seconds: number) => {
  const { scale, start, end, steps } = plan.settings;
  const time = Math.max(start, Math.min(end, seconds));
  const root = plushWalkRoot(plan.path, plan.settings, time);
  const left = footAt(plan, -1, time),
    right = footAt(plan, 1, time);
  const phase = ((time - start) / ((end - start) / steps)) * Math.PI;
  const moving = ease((time - start) / 0.8) * ease((end - time) / 0.8);
  const sway = Math.sin(phase - 0.45) * moving;
  const position = root.position.clone();
  position.y =
    plan.ground(position.x, position.z) +
    scale * (2.15 + 0.045 * Math.cos(phase * 2 - 0.6) * moving);
  position.add(
    new Vector3(scale * 0.045 * sway, 0, 0).applyAxisAngle(up, root.yaw),
  );
  const rotation = new Quaternion().setFromEuler(
    new Euler(
      0.026 * moving,
      root.yaw + 0.022 * Math.sin(phase) * moving,
      -0.025 * sway,
      "YXZ",
    ),
  );
  const inverse = rotation.clone().invert();
  const local = (p: Vector3): Point3 =>
    p
      .clone()
      .sub(position)
      .applyQuaternion(inverse)
      .divideScalar(scale)
      .toArray();
  const footRotation = (
    f: typeof left,
  ): readonly [number, number, number, number] =>
    inverse
      .clone()
      .multiply(
        new Quaternion().setFromEuler(new Euler(f.pitch, f.yaw, 0, "YXZ")),
      )
      .multiply(
        new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2),
      )
      .toArray();
  const armSwing = Math.sin(phase - 0.18) * moving;
  const hand = (side: Side): Point3 => [
    side * 1.31,
    -0.12 + 0.015 * Math.cos(2 * phase) * moving,
    0.08 + side * 0.3 * armSwing,
  ];
  const targets = {
    leftAnkle: local(left.ankle),
    rightAnkle: local(right.ankle),
    leftHand: hand(-1),
    rightHand: hand(1),
  };
  const legReach = Math.max(
    ...([-1, 1] as const).map((side) =>
      new Vector3(
        ...targets[side === -1 ? "leftAnkle" : "rightAnkle"],
      ).distanceTo(new Vector3(side * FROG_ANATOMY.hipX, -0.63, 0.01)),
    ),
  );
  return {
    position,
    rotation,
    scale,
    targets,
    footRotations: { left: footRotation(left), right: footRotation(right) },
    feet: { left, right },
    legReach,
    moving,
  };
};
