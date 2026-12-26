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

const plans = new WeakMap<NeighborhoodData, PlushWalkPlan>();
/** A short excerpt of the user's daily exit route, on the retained garden link.
 * It passes between the raised beds toward the northwest/Katharinen frontage. */
export const schoolDeparturePlan = (data: NeighborhoodData) => {
  let plan = plans.get(data);
  if (!plan) {
    plan = planPlushWalk(
      new LineCurve3(
        new Vector3(-30.1, 0, -6.57),
        new Vector3(-32.6, 0, -8.32),
      ),
      (x, z) => terrainSurfaceHeight(data, x, z) + 0.003,
      { scale: 0.27, start: 0.15, end: 5.7, steps: 10 },
    );
    plans.set(data, plan);
  }
  return plan;
};

/** Frontal retreat/crane: the school and garden open up behind the walking frog. */
export const schoolDepartureCamera = (
  data: NeighborhoodData,
  seconds: number,
) => {
  const plan = schoolDeparturePlan(data),
    root = plushWalkRoot(plan.path, plan.settings, seconds);
  const u = Math.max(0, Math.min(1, seconds / 6)),
    ease = u ** 3 * (10 - 15 * u + 6 * u * u);
  const floor = plan.ground(root.position.x, root.position.z);
  // Lead from NNW so the camera-to-actor sightline clears the low western crown.
  const retreat = new Vector3(-0.3, 0, -1).normalize();
  const eye = root.position.clone().addScaledVector(retreat, 4.8 + 7.7 * ease);
  eye.y = floor + 2.4 + 7.6 * ease;
  const target = root.position.clone().setY(floor + 0.85 + 4.15 * ease);
  return {
    eye,
    target,
    fov: 64,
    near: Math.max(0.15, eye.distanceTo(target) / 40),
  };
};
