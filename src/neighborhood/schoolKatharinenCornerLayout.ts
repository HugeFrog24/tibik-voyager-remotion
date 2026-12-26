import { LineCurve3, Vector3 } from "three";
import { planPlushWalk, type PlushWalkPlan } from "../frog/plushWalk.ts";
import { katharinenLayout } from "./katharinenLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";

const plans = new WeakMap<NeighborhoodData, PlushWalkPlan>();
/** Continue north on the existing frontage footway, back facing the camera. */
export const schoolKatharinenDeparturePlan = (data: NeighborhoodData) => {
  let plan = plans.get(data);
  if (!plan) {
    const k = katharinenLayout(data),
      // Same northbound axis and .475s cadence, with enough unseen continuation
      // to avoid decelerating before the new five-second cut. Preserve the old
      // 1.7/(2.85-.57) m/s cruise speed from the original C2 walk profile.
      [ax, az] = k.world(0.5, 5.2),
      [bx, bz] = k.world(0.5 + (1.7 / (2.85 - 0.57)) * (6.65 - 1.15), 5.2);
    plan = planPlushWalk(
      new LineCurve3(new Vector3(ax, 0, az), new Vector3(bx, 0, bz)),
      (x, z) => terrainSurfaceHeight(data, x, z) + 0.003,
      { scale: 0.27, start: 0.1, end: 6.75, steps: 14 },
    );
    plans.set(data, plan);
  }
  return plan;
};

/** Street-level southeast corner; retain the surveyed frontage and its fixtures. */
export const schoolKatharinenCornerCamera = (
  data: NeighborhoodData,
  seconds: number,
) => {
  const u = Math.max(0, Math.min(1, seconds / 5));
  const ease = u ** 3 * (10 - 15 * u + 6 * u * u);
  const x = -24.5 - 0.65 * ease,
    z = -35.5 - 0.35 * ease;
  return {
    eye: new Vector3(x, terrainSurfaceHeight(data, x, z) + 1.65, z),
    target: new Vector3(-40, 15 + 0.35 * ease, -51.5),
    fov: 66,
    near: 0.5,
  };
};
