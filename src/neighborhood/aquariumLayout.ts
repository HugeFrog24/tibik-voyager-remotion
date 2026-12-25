import { Vector3 } from "three";
import { westHallLayout, WEST_HALL } from "./westHallLayout.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";

/** Existing cabinet/tank dimensions; contents use tank-local metres. */
export const AQUARIUM = {
  halfX: 0.255,
  halfZ: 0.765,
  gravelTop: 0.8125,
  waterY: 1.23,
  fishRadius: 0.035,
  fishBack: -0.105,
  fishFront: 0.06,
} as const;
export const aquariumWaterHeight = (x: number, z: number, seconds: number) =>
  AQUARIUM.waterY +
  0.0015 * Math.sin(22 * x + 17 * z - 2.2 * seconds) +
  0.0008 * Math.sin(29 * z + 1.7 * seconds - 11 * x);

export const aquariumFishPose = (id: number, seconds: number) => {
  const level = Math.floor(id / 2),
    speed = (2 * Math.PI) / (10 + level * 2),
    angle = seconds * speed + level * 0.8 + (id % 2) * Math.PI;
  const position: [number, number, number] = [
    0.065 + 0.06 * Math.cos(angle),
    0.93 + 0.08 * level + 0.002 * Math.sin(2 * angle),
    0.55 * Math.sin(angle),
  ];
  const yaw = Math.atan2(-0.06 * Math.sin(angle), 0.55 * Math.cos(angle));
  const axis = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const center = new Vector3(...position);
  return {
    position,
    yaw,
    tail: 0.36 * Math.sin(seconds * 12 + id),
    // Conservative swept capsules include the body, fins and wagging tail.
    a: center.clone().addScaledVector(axis, AQUARIUM.fishBack),
    b: center.clone().addScaledVector(axis, AQUARIUM.fishFront),
    radius: AQUARIUM.fishRadius,
  };
};

/** Rear planting zone leaves the entire front swimming circuit clear. */
export const AQUARIUM_PLANTS = [-0.62, -0.37, -0.1, 0.18, 0.43, 0.65].map(
  (z, i) => ({
    id: i,
    kind: i % 2 ? ("flower" as const) : ("coral" as const),
    x: -0.19,
    z,
    bottom: AQUARIUM.gravelTop,
    height: 0.13 + (i % 3) * 0.025,
    radius: 0.055,
    color: ["#d87951", "#e2b875", "#9d75b6", "#d2b1d1", "#db8e78", "#e4c271"][
      i
    ],
  }),
);
export const aquariumBubbles = (seconds: number) =>
  Array.from({ length: 44 }, (_, i) => {
    const phase =
      (((seconds * (0.25 + (i % 3) * 0.025) + i * 0.61803398875) % 1) + 1) % 1;
    return {
      id: i,
      radius: 0.0028 + (i % 4) * 0.0008,
      position: [
        -0.09 + 0.007 * Math.sin(phase * 9 + i),
        AQUARIUM.gravelTop +
          0.018 +
          phase * (AQUARIUM.waterY - AQUARIUM.gravelTop - 0.034),
        (i % 2 ? -0.7 : 0.7) + 0.008 * Math.cos(phase * 7 + i),
      ] as [number, number, number],
      opacity: Math.min(1, phase * 14, (1 - phase) * 12) * 0.55,
    };
  });

export const aquariumShotCamera = (data: NeighborhoodData, seconds: number) => {
  const h = westHallLayout(data),
    u = Math.max(0, Math.min(1, seconds / 9)),
    s = u * u * (3 - 2 * u);
  return {
    eye: [h.east - 0.22, 1.8 - 0.3 * s, 8.2 + 0.45 * s],
    target: [
      h.west + 0.32 - 0.27 * s,
      1.08 + 0.5 * s,
      WEST_HALL.aquariumZ + 0.05 + 2.35 * s,
    ],
    fov: 80 - 4 * s,
  };
};
