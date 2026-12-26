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
      [ax, az] = k.world(6, 5.2),
      [bx, bz] = k.world(7.7, 5.2);
    plan = planPlushWalk(
      new LineCurve3(new Vector3(ax, 0, az), new Vector3(bx, 0, bz)),
      (x, z) => terrainSurfaceHeight(data, x, z) + 0.003,
      { scale: 0.27, start: 0.1, end: 2.95, steps: 6 },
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
  const u = Math.max(0, Math.min(1, seconds / 3));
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
