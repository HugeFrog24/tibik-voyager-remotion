import { Vector3 } from "three";
import { westHallLayout, WEST_HALL } from "./westHallLayout.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import { schoolFilmShot } from "./schoolFilmSchedule.ts";
import { brailleBoardCell } from "./brailleAlphabet.ts";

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

const lensEase = (value: number) => {
  const u = Math.max(0, Math.min(1, value));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const boardPull = (seconds: number) => lensEase((seconds - 3.8) / 3);
const shotSubjects = (data: NeighborhoodData, seconds: number) => {
  const h = westHallLayout(data),
    fish = aquariumFishPose(0, seconds + schoolFilmShot("aquarium").at),
    cell = brailleBoardCell(18);
  return {
    fish: new Vector3(
      h.west + 0.32 + fish.position[0],
      fish.position[1],
      WEST_HALL.aquariumZ + fish.position[2],
    ),
    // S, with R/T and their print labels alongside it, using the real mounted cells.
    board: new Vector3(
      h.west + 0.11,
      WEST_HALL.boardY + cell.y - 0.078,
      WEST_HALL.boardZ - cell.x - 0.039,
    ),
  };
};

/** Fixed operator position: optical zoom, tank hold, then pan/zoom to the board.
 * Incommensurate angular frequencies combine framing drift and hand tremor. */
export const aquariumShotCamera = (data: NeighborhoodData, seconds: number) => {
  const h = westHallLayout(data),
    t = Math.max(0, Math.min(9, seconds)),
    zoom = lensEase((t - 0.6) / 2.8),
    pan = boardPull(t),
    subjects = shotSubjects(data, t),
    target = new Vector3(h.west + 0.1, 1.4, 8.45)
      .lerp(subjects.fish, zoom)
      .lerp(subjects.board, pan),
    // Interpolate lens magnification geometrically rather than cropping the image.
    lens =
      Math.tan((116 * Math.PI) / 360) *
      (Math.tan((36 * Math.PI) / 360) / Math.tan((116 * Math.PI) / 360)) **
        zoom *
      (Math.tan((18 * Math.PI) / 360) / 0.9 / Math.tan((36 * Math.PI) / 360)) **
        pan,
    // A longer, gentler tank zoom retains context; the board still ends on letter detail.
    fov = (Math.atan(lens) * 360) / Math.PI,
    steadiness = 0.2 + (0.8 * lens) / Math.tan((116 * Math.PI) / 360);
  target.y += 0.06 * pan; // Include the print labels above the raised-dot cells.
  return {
    eye: [h.east - 0.3, 1.9, 7.4],
    target: target.toArray(),
    yaw:
      steadiness *
      (0.008 * Math.sin(t * 0.79 + 0.2) +
        0.003 * Math.sin(t * 2.13 + 1.4) +
        0.0015 * Math.sin(t * 5.4 + 2.1)),
    pitch:
      steadiness *
      (0.005 * Math.sin(t * 1.17 + 0.8) +
        0.0023 * Math.sin(t * 3.43 + 0.2) +
        0.0009 * Math.sin(t * 7.1 + 0.6)),
    roll:
      0.008 * Math.sin(t * 1.05 + 0.4) +
      0.0035 * Math.sin(t * 2.9 + 1.6) +
      0.0017 * Math.sin(t * 6.7 + 0.2),
    fov,
  };
};

/** Postprocessing 6.39 measures radial camera distance in scene metres.
 * Hold fish focus through the first zoom and hold; pull with the pan, then hold.
 * No damped autofocus or dependence on previously rendered frames. */
export const aquariumShotFocus = (data: NeighborhoodData, seconds: number) => {
  const eye = new Vector3(...aquariumShotCamera(data, seconds).eye),
    { fish, board } = shotSubjects(data, seconds),
    progress = boardPull(seconds);
  return {
    distance:
      eye.distanceTo(fish) * (1 - progress) + eye.distanceTo(board) * progress,
    range: 0.18 + 0.62 * progress,
    bokehScale: 5,
  };
};
