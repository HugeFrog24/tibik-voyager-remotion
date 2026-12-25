import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { FacadeBox } from "./sceneTypes.ts";

/** Additional road-side timber balance/climbing structure, interpreted from the user's sketch. */
export const BALANCE_PLAYGROUND = {
  center: [28.2, 31.8] as const,
  yaw: 0,
  centralHeight: 0.8,
  railHeight: 0.73,
  // User's aerial review extends the woodchips east without shifting the timber S.
  surfaceBounds: [22.2, 27.8, 37.5, 35.8] as const,
  wood: "#977650",
  rubber: "#668e75",
};
export const balanceSurfacePolygon = (): [number, number][] => {
  const [west, north, east, south] = BALANCE_PLAYGROUND.surfaceBounds;
  return [[west, north], [east, north], [east, south], [west, south]];
};
export const balancePlaygroundPoint = (
  x: number,
  z: number,
): [number, number] => {
  const c = BALANCE_PLAYGROUND,
    cos = Math.cos(c.yaw),
    sin = Math.sin(c.yaw);
  return [c.center[0] + x * cos + z * sin, c.center[1] - x * sin + z * cos];
};
export type BalanceBeam = {
  a: [number, number, number];
  b: [number, number, number];
  width: number;
  color: string;
};
export const balancePlaygroundLayout = (data: NeighborhoodData) => {
  const c = BALANCE_PLAYGROUND,
    [cx, cz] = c.center,
    base = terrainSurfaceHeight(data, cx, cz) + 0.035,
    floor = base + c.centralHeight;
  const boards: (FacadeBox & { rotationZ?: number; rotationY?: number })[] = [],
    beams: BalanceBeam[] = [];
  const point = (x: number, y: number, z: number) => {
    const [px, pz] = balancePlaygroundPoint(x, z);
    return [px, y, pz] as [number, number, number];
  };
  const beam = (
    a: [number, number, number],
    b: [number, number, number],
    width = 0.07,
    color = "#8b6a48",
  ) => beams.push({ a, b, width, color });
  const post = (x: number, z: number, y: number, support = false) => {
    const bottom = support
      ? terrainSurfaceHeight(data, ...balancePlaygroundPoint(x, z)) - 0.04
      : y - 0.035;
    beam(point(x, bottom, z), point(x, y + c.railHeight, z), 0.075);
  };
  // Long central boxed standing platform, with the two offset branch openings.
  for (let z = -2.5; z < 3.1; z += 0.14)
    boards.push({
      position: point(0, floor - 0.03, z + 0.066),
      scale: [1.3, 0.06, Math.min(0.132, 3.1 - z)],
      rotationY: c.yaw,
      color: c.wood,
    });
  for (const x of [-0.5, 0.5])
    beam(
      point(x, floor - 0.18, -2.5),
      point(x, floor - 0.18, 3.1),
      0.14,
      "#785e42",
    );
  const sideRail = (x: number, a: number, b: number) => {
    const count = Math.ceil((b - a) / 0.85);
    for (let i = 0; i <= count; i++)
      post(x, a + ((b - a) * i) / count, floor, i === 0 || i === count);
    for (const h of [0.37, c.railHeight])
      beam(point(x, floor + h, a), point(x, floor + h, b), 0.065);
  };
  sideRail(0.65, -2.5, 1.2);
  sideRail(0.65, 2.5, 3.1);
  sideRail(-0.65, -1.2, 3.1);
  for (const z of [-2.5, 3.1])
    for (const h of [0.37, c.railHeight])
      beam(point(-0.65, floor + h, z), point(0.65, floor + h, z), 0.065);
  // Sketch's two arms slope toward ground in opposite east-west directions.
  for (const [sign, outer, z] of [
    [-1, 5.3, -1.85],
    [1, 4.4, 1.85],
  ] as const) {
    const inner = 0.65,
      length = outer - inner,
      end =
        terrainSurfaceHeight(data, ...balancePlaygroundPoint(sign * outer, z)) +
        0.09;
    const yAt = (t: number) => floor + (end - floor) * t;
    const count = Math.ceil(length / 0.14),
      pitch = length / count;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      boards.push({
        position: point(sign * (inner + t * length), yAt(t) - 0.03, z),
        scale: [pitch - 0.007, 0.06, 1.3],
        rotationY: c.yaw,
        rotationZ: Math.atan2((end - floor) * sign, length),
        color: i % 4 === 0 ? "#a4865d" : c.wood,
      });
    }
    for (const edge of [-0.65, 0.65]) {
      for (const h of [0.37, c.railHeight])
        beam(
          point(sign * inner, floor + h, z + edge),
          point(sign * outer, end + h, z + edge),
          0.065,
        );
      beam(
        point(sign * inner, floor - 0.16, z + edge * 0.8),
        point(sign * outer, end - 0.1, z + edge * 0.8),
        0.13,
        "#785e42",
      );
      const posts = Math.ceil(length / 0.95);
      for (let i = 0; i <= posts; i++) {
        const t = i / posts;
        post(
          sign * (inner + t * length),
          z + edge,
          yAt(t),
          i % 2 === 0 && t < 0.98,
        );
      }
    }
  }
  return { base, floor, boards, beams };
};
