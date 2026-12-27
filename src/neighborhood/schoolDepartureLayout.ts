import { LineCurve3, Vector3 } from "three";
import {
  planPlushWalk,
  plushWalkRoot,
  type PlushWalkPlan,
} from "../frog/plushWalk.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { schoolArrivalLayout } from "./schoolArrivalLayout.ts";

const plans = new WeakMap<NeighborhoodData, PlushWalkPlan>();
/** Step away from the actual west entrance along its existing paved apron. */
export const schoolDeparturePlan = (data: NeighborhoodData) => {
  let plan = plans.get(data);
  if (!plan) {
    const arrival = schoolArrivalLayout(data).path;
    const from = arrival.getPointAt(1),
      originalEnd = arrival.getPointAt(0.35);
    // Both acceleration and initial double support happen before the edit.
    // Back up the unseen path origin by the ramp's half-speed distance, so
    // frame zero retains the old entrance position while already mid-stride.
    const speed = from.distanceTo(originalEnd) / (5.55 - 1.11),
      direction = originalEnd.clone().sub(from).normalize(),
      leadIn = 1.15,
      duration = 18 * 0.4625,
      pathStart = from
        .clone()
        .addScaledVector(direction, (-speed * leadIn) / 2),
      to = pathStart
        .clone()
        .addScaledVector(direction, speed * (duration - leadIn));
    plan = planPlushWalk(
      new LineCurve3(pathStart, to),
      (x, z) => terrainSurfaceHeight(data, x, z) + 0.003,
      // Same cruise speed/cadence; braking begins at6.025s, after the cut.
      { scale: 0.27, start: -leadIn, end: duration - leadIn, steps: 18 },
    );
    plans.set(data, plan);
  }
  return plan;
};

/** Lead the exit with the Transit visible, then gently reveal the courtyard. */
export const schoolDepartureCamera = (
  data: NeighborhoodData,
  seconds: number,
) => {
  const plan = schoolDeparturePlan(data),
    root = plushWalkRoot(plan.path, plan.settings, seconds);
  const u = Math.max(0, Math.min(1, seconds / 6)),
    ease = u ** 3 * (10 - 15 * u + 6 * u * u);
  const floor = plan.ground(root.position.x, root.position.z);
  const forward = new Vector3(Math.sin(root.yaw), 0, Math.cos(root.yaw));
  const south = new Vector3(forward.z, 0, -forward.x);
  const v = Math.max(0, Math.min(1, (seconds - 0.8) / 5.2)),
    lift = v ** 3 * (10 - 15 * v + 6 * v * v);
  const eye = root.position
    .clone()
    .addScaledVector(forward, 8 + 10 * ease)
    .addScaledVector(south, 2.2);
  const opening = plushWalkRoot(plan.path, plan.settings, 0).position;
  eye.y = plan.ground(opening.x, opening.z) + 1.9 + 8.1 * lift;
  const target = root.position
    .clone()
    .addScaledVector(south, 1.3 - 0.5 * ease)
    .setY(floor + 0.85 + 1.6 * lift);
  return {
    eye,
    target,
    fov: 64,
    near: Math.max(0.15, eye.distanceTo(target) / 40),
  };
};
