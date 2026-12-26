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
      // Preroll the walk so the first frame is already at cruise speed, with
      // its first on-screen root at the previous starting position. Continue
      // beyond the cut; preserve the northbound speed and .475s cadence.
      speed = 1.7 / (2.85 - 0.57),
      [sx, sz] = k.world(0.5 - speed * 0.575, 5.2),
      [bx, bz] = k.world(0.5 - speed * 0.575 + speed * (8.55 - 1.15), 5.2);
    plan = planPlushWalk(
      new LineCurve3(new Vector3(sx, 0, sz), new Vector3(bx, 0, bz)),
      (x, z) => terrainSurfaceHeight(data, x, z) + 0.003,
      { scale: 0.27, start: -1.15, end: 7.4, steps: 18 },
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
