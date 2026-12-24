import type { GroundPoint } from "./sceneTypes.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";

export const NEST_SWING = {
  center: [-25.7, 41.4] as GroundPoint,
  sandboxWidth: 6,
  sandboxDepth: 5,
  frameSpan: 3.4,
  footSpread: 2.4,
  beamHeight: 2.65,
  basketRadius: 0.65,
  seatHeight: 0.57,
  bowlSag: 0.21,
  colors: {
    wood: "#b58b51",
    blue: "#0679bc",
    red: "#d63732",
    net: "#202d32",
    chain: "#8f9994",
  },
  removedTreeIds: ["west-crown-16"],
  removedOsmTreeIds: [7114172540],
};
/** @internal Test/build inspection API; retained outside the render graph. */
export const NEST_SWING_SANDBOX: GroundPoint[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
].map(([x, z]) => [
  NEST_SWING.center[0] + (x * NEST_SWING.sandboxWidth) / 2,
  NEST_SWING.center[1] + (z * NEST_SWING.sandboxDepth) / 2,
]);
// North is screen-left in the marked west-grounds view. Fit within the space
// beyond the yard paving, retaining 1.5 m of lawn before the swing's sand.
/** @internal Test/build inspection API; retained outside the render graph. */
export const COMPANION_SANDBOX = {
  center: [-25.7, 35.9] as GroundPoint,
  width: 4.6,
  depth: 3.0,
  polygon: [
    [-28, 34.4],
    [-23.4, 34.4],
    [-23.4, 37.4],
    [-28, 37.4],
  ] as GroundPoint[],
};
export const NEST_SANDBOXES = [NEST_SWING_SANDBOX, COMPANION_SANDBOX.polygon];

export const NEST_SWING_BENCH = {
  center: [-19.3, 44.7] as GroundPoint,
  length: 1.8,
  seatHeight: 0.45,
  facing: "north" as const,
};
export const nestSwingBench = (data: NeighborhoodData) => {
  const c = NEST_SWING_BENCH,
    [x, z] = c.center,
    seat = terrainSurfaceHeight(data, x, z) + c.seatHeight;
  const boxes: (FacadeBox & { material: "wood" | "metal" })[] = [];
  const add = (
    position: [number, number, number],
    scale: [number, number, number],
    material: "wood" | "metal",
  ) =>
    boxes.push({
      position,
      scale,
      material,
      color: material === "wood" ? "#a3865c" : "#4b5553",
    });
  for (const dx of [-0.64, 0.64]) {
    for (const dz of [-0.18, 0.18]) {
      const base = terrainSurfaceHeight(data, x + dx, z + dz) - 0.015,
        top = dz > 0 ? seat + 0.42 : seat - 0.035;
      add(
        [x + dx, (base + top) / 2, z + dz],
        [0.055, top - base, 0.055],
        "metal",
      );
    }
    add([x + dx, seat - 0.055, z], [0.065, 0.07, 0.53], "metal");
  }
  for (let i = 0; i < 5; i++)
    add([x, seat, z + (i - 2) * 0.098], [c.length, 0.04, 0.088], "wood");
  // Backrest on the southern edge: the seated viewer faces north into the yard.
  for (const y of [0.15, 0.28, 0.41])
    add([x, seat + y, z + 0.24], [c.length, 0.095, 0.045], "wood");
  return boxes;
};
export type SwingBar = {
  a: [number, number, number];
  b: [number, number, number];
  radius: number;
  color: string;
};
export const nestSwingLayout = (data: NeighborhoodData) => {
  const c = NEST_SWING,
    [x, z] = c.center,
    base = terrainSurfaceHeight(data, x, z) + 0.045,
    beamY = base + c.beamHeight;
  const wood: SwingBar[] = [],
    red: SwingBar[] = [],
    chains: SwingBar[] = [],
    edging: SwingBar[] = [];
  for (const end of [-1, 1]) {
    const pz = z + (end * c.frameSpan) / 2;
    for (const side of [-1, 1]) {
      const px = x + (side * c.footSpread) / 2;
      wood.push({
        a: [px, terrainSurfaceHeight(data, px, pz) - 0.1, pz],
        b: [x + side * 0.05, beamY + 0.1, pz],
        radius: 0.11,
        color: c.colors.wood,
      });
    }
    const splitY = base + 1.65;
    chains.push({
      a: [x, beamY - 0.1, z + end * 0.88],
      b: [x, splitY, z + end * 0.79],
      radius: 0.013,
      color: c.colors.chain,
    });
    for (const side of [-1, 1])
      red.push({
        a: [x, splitY, z + end * 0.79],
        b: [x + side * 0.34, base + c.seatHeight, z + end * 0.53],
        radius: 0.024,
        color: c.colors.red,
      });
  }
  wood.push({
    a: [x, beamY, z - c.frameSpan / 2 - 0.28],
    b: [x, beamY, z + c.frameSpan / 2 + 0.28],
    radius: 0.12,
    color: c.colors.wood,
  });
  for (const polygon of NEST_SANDBOXES)
    for (let i = 0; i < 4; i++) {
      const a = polygon[i],
        b = polygon[(i + 1) % 4];
      edging.push({
        a: [a[0], terrainSurfaceHeight(data, ...a) + 0.08, a[1]],
        b: [b[0], terrainSurfaceHeight(data, ...b) + 0.08, b[1]],
        radius: 0.08,
        color: "#887252",
      });
    }
  return { base, beamY, wood, red, chains, edging };
};
