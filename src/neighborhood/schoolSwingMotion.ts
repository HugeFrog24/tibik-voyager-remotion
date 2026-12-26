import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { plushFinGeometry, plushFootPoints } from "../frog/plushFinGeometry.ts";
import { plushSeatedSupportPoints } from "../frog/plushSeated.ts";
import type { Point3 } from "../frog/rigMath.ts";
import { NEST_SWING as C, nestSwingLayout } from "./nestSwingLayout.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import { earthGravity } from "../earthPhysics.ts";

const SCHOOL_SWING = { seconds: 8, scale: 0.27, step: 1 / 240 };
const length = C.beamHeight - 0.1 - C.seatHeight;
const naturalFrequency = Math.sqrt(earthGravity(C.seatHeight) / length);
// Small, damped nonlinear pendulum with a weak twice-per-cycle body pump.
// RK4 is sampled on a fixed clock, never advanced by playback/render order.
const acceleration = (t: number, angle: number, speed: number) =>
  -(earthGravity(C.beamHeight - 0.1 - length * Math.cos(angle)) / length) *
    (1 + 0.035 * Math.cos(2 * naturalFrequency * t + 0.7)) *
    Math.sin(angle) -
  0.035 * speed;
const motion = (() => {
  const rows = [{ angle: -0.27, speed: 0.12 }],
    h = SCHOOL_SWING.step;
  for (let i = 0; i < SCHOOL_SWING.seconds / h; i++) {
    const { angle: a, speed: v } = rows[i],
      t = i * h;
    const a1 = v,
      v1 = acceleration(t, a, v);
    const a2 = v + (v1 * h) / 2,
      v2 = acceleration(t + h / 2, a + (a1 * h) / 2, v + (v1 * h) / 2);
    const a3 = v + (v2 * h) / 2,
      v3 = acceleration(t + h / 2, a + (a2 * h) / 2, v + (v2 * h) / 2);
    const a4 = v + v3 * h,
      v4 = acceleration(t + h, a + a3 * h, v + v3 * h);
    rows.push({
      angle: a + (h * (a1 + 2 * a2 + 2 * a3 + a4)) / 6,
      speed: v + (h * (v1 + 2 * v2 + 2 * v3 + v4)) / 6,
    });
  }
  return rows;
})();
export const schoolSwingPendulum = (seconds: number) => {
  const t =
    Math.max(0, Math.min(SCHOOL_SWING.seconds, seconds)) / SCHOOL_SWING.step;
  const i = Math.min(motion.length - 2, Math.floor(t)),
    f = t - i,
    h = SCHOOL_SWING.step;
  const a = motion[i],
    b = motion[i + 1];
  // Hermite interpolation retains velocity continuity between fixed samples.
  return {
    angle:
      (2 * f ** 3 - 3 * f ** 2 + 1) * a.angle +
      (f ** 3 - 2 * f ** 2 + f) * h * a.speed +
      (-2 * f ** 3 + 3 * f ** 2) * b.angle +
      (f ** 3 - f ** 2) * h * b.speed,
    speed: (1 - f) * a.speed + f * b.speed,
  };
};

/** Local basket surface, including the actual hoop's upper semicircle. */
const swingSeatSurface = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  if (r > C.basketRadius + 0.047) return -Infinity;
  if (Math.abs(r - C.basketRadius) <= 0.047)
    return C.seatHeight + Math.sqrt(0.047 ** 2 - (r - C.basketRadius) ** 2);
  return C.seatHeight - C.bowlSag * (1 - (r * r) / C.basketRadius ** 2) + 0.008;
};
const support = plushSeatedSupportPoints();
const feet = plushFootPoints(SCHOOL_SWING.scale, 0);
const finPoints = (() => {
  const g = plushFinGeometry(),
    p = g.attributes.position;
  const points = Array.from({ length: p.count }, (_, i) =>
    new Vector3().fromBufferAttribute(p, i),
  );
  g.dispose();
  return points;
})();
const palmOffset = (() => {
  let lo = 0.024,
    hi = 0.2;
  for (let i = 0; i < 24; i++) {
    const d = (lo + hi) / 2;
    const clearance = Math.min(
      ...finPoints.map((p) =>
        Math.hypot(p.x * SCHOOL_SWING.scale, p.z * SCHOOL_SWING.scale - d),
      ),
    );
    if (clearance < 0.025) lo = d;
    else hi = d;
  }
  return hi;
})();
const yaw = new Quaternion().setFromAxisAngle(
  new Vector3(0, 1, 0),
  Math.PI / 2,
);
const footRotation = new Quaternion().setFromEuler(
  new Euler(-Math.PI / 2, 0, 0),
);
const tuple = (v: Vector3): Point3 => [v.x, v.y, v.z];
const quat = (q: Quaternion): [number, number, number, number] => [
  q.x,
  q.y,
  q.z,
  q.w,
];

export const schoolSwingPose = (data: NeighborhoodData, seconds: number) => {
  const { base, beamY, red, chains } = nestSwingLayout(data);
  const { angle, speed } = schoolSwingPendulum(seconds);
  const pivot = new Vector3(C.center[0], beamY - 0.1, C.center[1]);
  const suspension = new Quaternion().setFromAxisAngle(
    new Vector3(0, 0, 1),
    angle,
  );
  const seatToWorld = (p: Vector3) =>
    p
      .clone()
      .add(new Vector3(0, base, 0))
      .sub(new Vector3(0, pivot.y, 0))
      .applyQuaternion(suspension)
      .add(pivot);
  // A small anticipatory lean; pelvis is re-seated on the net each pose.
  const lean = 0.035 * Math.sin(seconds * 2.2 + 0.6) - 0.035 * speed;
  const bodyRotation = yaw
    .clone()
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lean));
  const inverse = bodyRotation.clone().invert(),
    scale = SCHOOL_SWING.scale;
  const body = new Vector3(0, 0, 0);
  body.y = Math.max(
    ...support.map((p) => {
      const v = p
        .clone()
        .multiplyScalar(scale)
        .applyQuaternion(bodyRotation)
        .add(body);
      return swingSeatSurface(v.x, v.z) - v.y;
    }),
  );
  const local = (p: Vector3) =>
    tuple(p.clone().sub(body).applyQuaternion(inverse).divideScalar(scale));
  const targets: Record<string, Point3> = {};
  const handRotations: Record<string, [number, number, number, number]> = {};
  const footRotations: Record<string, [number, number, number, number]> = {};
  const grips: {
    side: "left" | "right";
    bar: number;
    point: Vector3;
    wrist: Vector3;
    rotation: Quaternion;
  }[] = [];
  const ankles: Vector3[] = [];
  for (const side of [-1, 1] as const) {
    const key = side === -1 ? "left" : "right";
    // Frog +Z faces east; its anatomical right is the southern sling.
    const end = -side,
      bar = end === -1 ? 1 : 3;
    const a = new Vector3(...red[bar].a).sub(
      new Vector3(C.center[0], base, C.center[1]),
    );
    const b = new Vector3(...red[bar].b).sub(
      new Vector3(C.center[0], base, C.center[1]),
    );
    const point = a.clone().lerp(b, 0.54);
    const up = a.clone().sub(b).normalize();
    const normal = new Vector3(0, 0, end)
      .addScaledVector(up, -new Vector3(0, 0, end).dot(up))
      .normalize();
    const across = up.clone().cross(normal).normalize();
    const rotation = new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(across, up, normal),
    );
    // Fit the padded palm against the cylindrical sling using its actual bevel vertices.
    const wrist = point.clone().addScaledVector(normal, -palmOffset);
    targets[`${key}Hand`] = local(wrist);
    handRotations[key] = quat(inverse.clone().multiply(rotation));
    grips.push({ side: key, bar, point, wrist, rotation });
    const ankle = new Vector3(0.27, 0, -side * 0.23);
    const rotated = feet.map((p) => p.clone().applyQuaternion(yaw));
    ankle.y = Math.max(
      ...rotated.map(
        (p) => swingSeatSurface(ankle.x + p.x, ankle.z + p.z) - p.y,
      ),
    );
    targets[`${key}Ankle`] = local(ankle);
    footRotations[key] = quat(
      inverse.clone().multiply(yaw).multiply(footRotation),
    );
    ankles.push(ankle);
  }
  return {
    angle,
    speed,
    pivot,
    suspension,
    base,
    red,
    chains,
    body,
    bodyRotation,
    scale,
    targets,
    handRotations,
    footRotations,
    grips,
    ankles,
    seatToWorld,
    seatSurface: swingSeatSurface,
  };
};

export const schoolSwingCamera = (data: NeighborhoodData, seconds: number) => {
  const base = nestSwingLayout(data).base,
    t = Math.max(0, Math.min(1, seconds / 8));
  return {
    eye: new Vector3(
      C.center[0] + 7.8 - t * 0.25,
      base + 3.25,
      C.center[1] - 2.8 + t * 0.1,
    ),
    target: new Vector3(C.center[0], base + 1.15, C.center[1]),
    fov: 48,
  };
};
