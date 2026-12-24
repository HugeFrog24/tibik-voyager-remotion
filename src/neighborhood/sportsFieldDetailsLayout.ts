import type { GroundPoint } from "./sceneTypes.ts";
import { RUNNING_TRACK } from "./runningTrackLayout.ts";

/** Image-interpreted footprint, not regulation or survey dimensions. */
export const LONG_JUMP = {
  pitCenter: [91.45, -22] as GroundPoint,
  angle: RUNNING_TRACK.angle,
  pitWidth: 6.2,
  pitLength: 8.3,
  runwayOffset: 0.28,
  runwayWidth: 2.4,
  runwayLength: 25.5,
  aquaFinishLength: 5,
  lineWidth: 0.065,
  borderWidth: 0.1,
  sand: "#c2af87",
  border: "#544e42",
} as const;

/** User-marked location; dimensions, weave and 35 mm lip are interpretations. */
export const FIELD_TRAMPOLINE = {
  center: [99.2, -2.1] as GroundPoint,
  angle: RUNNING_TRACK.angle,
  width: 5,
  length: 7.8,
  borderWidth: 0.28,
  borderHeight: 0.035,
  bedHeight: 0.012,
  meshPitch: 0.016,
  strandWidth: 0.011,
  border: "#382218",
  mesh: "#141614",
} as const;

const world = (
  center: GroundPoint,
  angle: number,
  [x, z]: GroundPoint,
): GroundPoint => [
  center[0] + x * Math.cos(angle) - z * Math.sin(angle),
  center[1] + x * Math.sin(angle) + z * Math.cos(angle),
];
const rectangle = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
): GroundPoint[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];
/** @internal Test/build inspection API; retained outside the render graph. */
export const jumpWorld = (p: GroundPoint) =>
  world(LONG_JUMP.pitCenter, LONG_JUMP.angle, p);
/** @internal Test/build inspection API; retained outside the render graph. */
export const trampolineWorld = (p: GroundPoint) =>
  world(FIELD_TRAMPOLINE.center, FIELD_TRAMPOLINE.angle, p);

export const sportsFieldDetailsLayout = () => {
  const c = LONG_JUMP,
    half = c.pitWidth / 2,
    north = -c.pitLength / 2,
    join = c.pitLength / 2;
  const left = c.runwayOffset - c.runwayWidth / 2,
    right = c.runwayOffset + c.runwayWidth / 2;
  const south = join + c.runwayLength,
    b = c.borderWidth;
  const jumpRect = (x0: number, z0: number, x1: number, z1: number) =>
    rectangle(x0, z0, x1, z1).map(jumpWorld);
  const t = FIELD_TRAMPOLINE,
    w = t.width / 2,
    l = t.length / 2,
    tb = t.borderWidth;
  const trampRect = (x0: number, z0: number, x1: number, z1: number) =>
    rectangle(x0, z0, x1, z1).map(trampolineWorld);
  const meshX: GroundPoint[][] = [],
    meshZ: GroundPoint[][] = [];
  const innerW = t.width - 2 * tb,
    innerL = t.length - 2 * tb;
  const columns = Math.ceil(innerW / t.meshPitch),
    rows = Math.ceil(innerL / t.meshPitch);
  for (let i = 0; i < columns; i++) {
    const x = -w + tb + ((i + 0.5) * innerW) / columns;
    meshX.push(
      trampRect(x - t.strandWidth / 2, -l + tb, x + t.strandWidth / 2, l - tb),
    );
  }
  for (let i = 0; i < rows; i++) {
    const z = -l + tb + ((i + 0.5) * innerL) / rows;
    meshZ.push(
      trampRect(-w + tb, z - t.strandWidth / 2, w - tb, z + t.strandWidth / 2),
    );
  }
  return {
    runway: jumpRect(left, join, right, south),
    runwaySurfaces: [
      {
        polygon: jumpRect(left, join, right, join + c.aquaFinishLength),
        color: RUNNING_TRACK.aqua,
      },
      {
        polygon: jumpRect(left, join + c.aquaFinishLength, right, south),
        color: RUNNING_TRACK.red,
      },
    ],
    pit: jumpRect(-half, north, half, join),
    // South edging opens exactly onto the runway; no raised curb across the run-in.
    pitBorder: [
      jumpRect(-half - b, north - b, half + b, north),
      jumpRect(-half - b, north, -half, join),
      jumpRect(half, north, half + b, join),
      jumpRect(-half - b, join, left, join + b),
      jumpRect(right, join, half + b, join + b),
    ],
    paint: [
      left + c.lineWidth / 2,
      c.runwayOffset,
      right - c.lineWidth / 2,
    ].map((x) =>
      jumpRect(x - c.lineWidth / 2, join, x + c.lineWidth / 2, south),
    ),
    trampoline: {
      footprint: trampRect(-w, -l, w, l),
      bed: trampRect(-w + tb, -l + tb, w - tb, l - tb),
      border: [
        trampRect(-w, -l, w, -l + tb),
        trampRect(-w, l - tb, w, l),
        trampRect(-w, -l + tb, -w + tb, l - tb),
        trampRect(w - tb, -l + tb, w, l - tb),
      ],
      meshX,
      meshZ,
    },
  };
};

const nearRectangle = (
  x: number,
  z: number,
  center: GroundPoint,
  angle: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  radius: number,
) => {
  const dx = x - center[0],
    dz = z - center[1];
  const u = dx * Math.cos(angle) + dz * Math.sin(angle);
  const v = -dx * Math.sin(angle) + dz * Math.cos(angle);
  return (
    Math.hypot(Math.max(x0 - u, 0, u - x1), Math.max(z0 - v, 0, v - z1)) <=
    radius
  );
};
/** Only excludes introduced understorey, never relocates measured trees. */
export const blocksSportsFieldDetails = (x: number, z: number, radius = 0) => {
  const c = LONG_JUMP,
    t = FIELD_TRAMPOLINE,
    b = c.borderWidth;
  return (
    nearRectangle(
      x,
      z,
      c.pitCenter,
      c.angle,
      -c.pitWidth / 2 - b,
      -c.pitLength / 2 - b,
      c.pitWidth / 2 + b,
      c.pitLength / 2 + b,
      radius,
    ) ||
    nearRectangle(
      x,
      z,
      c.pitCenter,
      c.angle,
      c.runwayOffset - c.runwayWidth / 2,
      c.pitLength / 2,
      c.runwayOffset + c.runwayWidth / 2,
      c.pitLength / 2 + c.runwayLength,
      radius,
    ) ||
    nearRectangle(
      x,
      z,
      t.center,
      t.angle,
      -t.width / 2,
      -t.length / 2,
      t.width / 2,
      t.length / 2,
      radius,
    )
  );
};
