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
    // Continue the route beyond the six-second cut. Preserve the old cruise
    // speed and .4625s step cadence; the deceleration/final plants stay unseen.
    const to = from.clone().lerp(originalEnd, (7.4 - 1.15) / (5.55 - 1.11));
    plan = planPlushWalk(
      new LineCurve3(from, to),
      (x, z) => terrainSurfaceHeight(data, x, z) + 0.003,
      { scale: 0.27, start: 0.15, end: 7.55, steps: 16 },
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
  eye.y =
    plan.ground(plan.path.getPointAt(0).x, plan.path.getPointAt(0).z) +
    1.9 +
    8.1 * lift;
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
