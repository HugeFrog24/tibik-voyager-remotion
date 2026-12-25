import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import {
  tableTennisLayout,
  type PlayBar,
  type PlayBox,
  type PlayPoint,
} from "./schoolPlaygroundLayout.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import { jumpWorld, LONG_JUMP } from "./sportsFieldDetailsLayout.ts";

/** @internal Test/build inspection API; retained outside the render graph. */
export const SPORTS_TABLE = {
  centerX: 69.8,
  centerZ: 3,
  length: 2.74,
  width: 1.525,
  height: 0.76,
};
export const SPORTS_TABLE_PAD: [number, number][] = [
  [66.6, -1.2],
  [74.1, -1.2],
  [74.1, 6.8],
  [66.6, 6.8],
];
/** @internal Test/build inspection API; retained outside the render graph. */
export const SPORTS_BENCHES = [
  [73.3, 0.9],
  [73.3, 4.6],
] as const;
/** @internal Test/build inspection API; retained outside the render graph. */
export const BASKET_COURT = {
  west: 64.8,
  east: 84.2,
  north: -24.4,
  south: -15.0,
};
// Interpreted DOP20 footprint: the table island sits in the broader gravel field.
export const RED_GRAVEL_COURT = {
  field: [
    [64.4, -13.1],
    [84.6, -13.1],
    [84.6, 7.8],
    [64.4, 7.8],
  ] as GroundPoint[],
  playing: [
    [64.8, -12.5],
    [84.2, -12.5],
    [84.2, -3.3],
    [64.8, -3.3],
  ] as GroundPoint[],
};
export const sportsLayout = (data: NeighborhoodData) => {
  // User-marked paved link: table-tennis/gravel island's east edge to the
  // west side of the runway's southern end. Reuse its rotated edge exactly.
  const runwaySouth = LONG_JUMP.pitLength / 2 + LONG_JUMP.runwayLength;
  const runwayWest = LONG_JUMP.runwayOffset - LONG_JUMP.runwayWidth / 2;
  const pathEndNorth = jumpWorld([runwayWest, runwaySouth - 1.5]);
  const pathEndSouth = jumpWorld([runwayWest, runwaySouth]);
  const islandEast = Math.max(...RED_GRAVEL_COURT.field.map(([x]) => x));
  const runwayPath: GroundPoint[] = [
    [islandEast, pathEndNorth[1]], pathEndNorth,
    pathEndSouth, [islandEast, pathEndSouth[1]],
  ];
  const table = tableTennisLayout(data, SPORTS_TABLE, Math.PI / 2),
    benches: PlayBox[] = [],
    bars: PlayBar[] = [],
    boxes: PlayBox[] = [];
  for (const [x, z] of SPORTS_BENCHES) {
    const y = terrainSurfaceHeight(data, x, z),
      wood = "#97754d",
      metal = "#454f4a";
    const box = (position: PlayPoint, scale: PlayPoint, color: string) =>
      benches.push({
        position,
        scale,
        color,
        material: color === wood ? "wood" : "paint",
      });
    // Length north-south, backrest east: people face west toward the table.
    for (let i = 0; i < 5; i++)
      box([x - 0.2 + i * 0.1, y + 0.45, z], [0.087, 0.055, 1.8], wood);
    for (let i = 0; i < 3; i++)
      box([x + 0.27, y + 0.64 + i * 0.115, z], [0.055, 0.098, 1.8], wood);
    for (const dz of [-0.65, 0.65]) {
      for (const dx of [-0.17, 0.2])
        box([x + dx, y + 0.215, z + dz], [0.055, 0.43, 0.055], metal);
      box([x, y + 0.395, z + dz], [0.48, 0.055, 0.055], metal);
      box([x + 0.28, y + 0.46, z + dz], [0.045, 0.9, 0.045], metal);
    }
  }
  const c = BASKET_COURT,
    midX = (c.west + c.east) / 2,
    midZ = (c.north + c.south) / 2;
  const markings: GroundPoint[][] = [];
  const line = (
    a: GroundPoint,
    b: GroundPoint,
    width = 0.065,
    target = markings,
  ) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz),
      nx = ((-dz / l) * width) / 2,
      nz = ((dx / l) * width) / 2;
    target.push([
      [a[0] + nx, a[1] + nz],
      [b[0] + nx, b[1] + nz],
      [b[0] - nx, b[1] - nz],
      [a[0] - nx, a[1] - nz],
    ]);
  };
  const arc = (x: number, z: number, r: number, a: number, b: number) => {
    const n = Math.ceil(((b - a) * r) / 0.16);
    for (let i = 0; i < n; i++)
      line(
        [
          x + Math.cos(a + ((b - a) * i) / n) * r,
          z + Math.sin(a + ((b - a) * i) / n) * r,
        ],
        [
          x + Math.cos(a + ((b - a) * (i + 1)) / n) * r,
          z + Math.sin(a + ((b - a) * (i + 1)) / n) * r,
        ],
      );
  };
  const corners: GroundPoint[] = [
    [c.west, c.north],
    [c.east, c.north],
    [c.east, c.south],
    [c.west, c.south],
  ];
  corners.forEach((p, i) => line(p, corners[(i + 1) % 4]));
  line([midX, c.north], [midX, c.south]);
  arc(midX, midZ, 0.95, 0, Math.PI * 2);
  const baskets: { rim: PlayPoint; backboard: PlayPoint }[] = [];
  for (const sign of [-1, 1]) {
    const end = sign < 0 ? c.west : c.east,
      inward = -sign,
      post = end + sign * 0.4,
      y = terrainSurfaceHeight(data, post, midZ);
    const bar = (
      a: PlayPoint,
      b: PlayPoint,
      radius = 0.065,
      color = "#687c7e",
    ) => bars.push({ a, b, radius, color, material: "metal" });
    bar([post, y, midZ], [post, y + 3.65, midZ]);
    bar([post, y + 3.58, midZ], [end + inward * 0.65, y + 3.58, midZ]);
    bar([post, y + 2.9, midZ], [end + inward * 0.65, y + 3.5, midZ], 0.035);
    const backboard: PlayPoint = [end + inward * 0.65, y + 3.35, midZ],
      rim: PlayPoint = [end + inward * 1.04, y + 3.05, midZ];
    boxes.push({
      position: backboard,
      scale: [0.075, 0.9, 1.35],
      color: "#c9d1c9",
      material: "paint",
    });
    boxes.push({
      position: [backboard[0] + inward * 0.042, backboard[1] - 0.12, midZ],
      scale: [0.008, 0.43, 0.59],
      color: "#e1e4dc",
      material: "paint",
    });
    bar([backboard[0], rim[1], midZ], [rim[0], rim[1], midZ], 0.025, "#a34e32");
    baskets.push({ rim, backboard });
    const free = end + inward * 3.1;
    line([end, midZ - 1.85], [free, midZ - 1.85]);
    line([free, midZ - 1.85], [free, midZ + 1.85]);
    line([free, midZ + 1.85], [end, midZ + 1.85]);
    arc(
      free,
      midZ,
      1.85,
      sign < 0 ? -Math.PI / 2 : Math.PI / 2,
      sign < 0 ? Math.PI / 2 : Math.PI * 1.5,
    );
  }
  const gravelMarkings: GroundPoint[][] = [];
  RED_GRAVEL_COURT.playing.forEach((p, i) =>
    line(p, RED_GRAVEL_COURT.playing[(i + 1) % 4], 0.075, gravelMarkings),
  );
  line([74.5, -12.5], [74.5, -3.3], 0.075, gravelMarkings);
  return {
    table,
    benches,
    bars,
    boxes,
    markings,
    gravelMarkings,
    baskets,
    court: corners,
    runwayPath,
  };
};
