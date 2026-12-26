import type { GroundPoint } from "./sceneTypes.ts";
import {
  WEST_SAND_AREAS,
  WEST_SHADE_SAIL,
  WEST_GROUNDS_MATERIALS,
} from "./schoolWestGroundsLayout.ts";
import { NEST_SANDBOXES, NEST_SWING } from "./nestSwingLayout.ts";
import {
  sportsFieldDetailsLayout,
  LONG_JUMP,
} from "./sportsFieldDetailsLayout.ts";
import { CLIMBING_FRAME } from "./schoolPlaygroundLayout.ts";

export type SandPatch = {
  id: string;
  polygon: GroundPoint[];
  color: string;
  top: number;
  seed: number;
  clearings: { x: number; z: number; radius: number }[];
  swingClearance?: boolean;
};
const c = CLIMBING_FRAME;
/** Material inventory: four courtyard sand areas plus the separate sports pit.
 * Woodchips, rubber mats, beige paving and table-tennis slabs are not sand. */
export const schoolSandPatches = (): SandPatch[] => [
  ...WEST_SAND_AREAS.map((p, i) => ({
    id: p.id,
    polygon: p.polygon,
    color: WEST_GROUNDS_MATERIALS.sand,
    top: 0.045,
    seed: 200 + i * 97,
    clearings:
      i === 0
        ? [
            ...[-1, 1].flatMap((x) =>
              [-1, 1].map((z) => ({
                x: c.towerX + x * 0.9,
                z: c.towerZ + z * 0.9,
                radius: 0.35,
              })),
            ),
            ...[c.netWestX, c.ladderWestX, c.towerX - 0.9].map((x) => ({
              x,
              z: c.towerZ,
              radius: 0.32,
            })),
            { x: c.towerX + 0.55, z: c.towerZ - 0.9 - c.slideRun, radius: 1.0 },
            ...[0.2, 0.55].map((t) => ({
              x: c.towerX + 0.55 * t,
              z: c.towerZ - 0.9 - c.slideRun * t,
              radius: 0.3,
            })),
          ]
        : WEST_SHADE_SAIL.anchors.map(([x, , z]) => ({ x, z, radius: 0.35 })),
  })),
  ...NEST_SANDBOXES.map((polygon, i) => ({
    id: i === 0 ? "nest-swing sand" : "companion sandbox",
    polygon,
    color: WEST_GROUNDS_MATERIALS.sand,
    top: 0.045,
    seed: 501 + i * 113,
    swingClearance: i === 0,
    clearings:
      i === 0
        ? [-1, 1].flatMap((s) =>
            [-1, 1].map((e) => ({
              x: NEST_SWING.center[0] + (s * NEST_SWING.footSpread) / 2,
              z: NEST_SWING.center[1] + (e * NEST_SWING.frameSpan) / 2,
              radius: 0.3,
            })),
          )
        : [],
  })),
  {
    id: "long-jump landing pit",
    polygon: sportsFieldDetailsLayout().pit,
    color: LONG_JUMP.sand,
    top: 0.003,
    seed: 907,
    clearings: [],
  },
];
const ease = (n: number) => {
  const a = Math.max(0, Math.min(1, n));
  return a * a * (3 - 2 * a);
};
const hash = (x: number, z: number, seed: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ seed;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const edgeDistance = (p: GroundPoint[], x: number, z: number) =>
  Math.min(
    ...p.map((a, i) => {
      const b = p[(i + 1) % p.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = Math.max(
          0,
          Math.min(
            1,
            ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz),
          ),
        );
      return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    }),
  );

/** No tile, periodic sine mould, reused stamp or mutable RNG: jittered,
 * differently sized/oriented elliptical mounds and hollows in world metres. */
export const sandReliefHeight = (p: SandPatch, x: number, z: number) => {
  let fade = ease(edgeDistance(p.polygon, x, z) / 0.55);
  for (const a of p.clearings)
    fade *= ease((Math.hypot(x - a.x, z - a.z) - a.radius) / 0.35);
  if (p.swingClearance) {
    const dx = Math.max(0, Math.abs(x - NEST_SWING.center[0]) - 2.65),
      dz = Math.max(0, Math.abs(z - NEST_SWING.center[1]) - 0.85);
    fade *= ease(Math.hypot(dx, dz) / 0.4);
  }
  const cell = 0.72,
    ix = Math.floor(x / cell),
    iz = Math.floor(z / cell);
  let h = 0;
  for (let i = ix - 2; i <= ix + 2; i++)
    for (let j = iz - 2; j <= iz + 2; j++) {
      const cx = (i + 0.08 + 0.84 * hash(i, j, p.seed)) * cell,
        cz = (j + 0.08 + 0.84 * hash(i, j, p.seed + 1)) * cell,
        angle = hash(i, j, p.seed + 2) * Math.PI * 2,
        dx = x - cx,
        dz = z - cz,
        a =
          (dx * Math.cos(angle) + dz * Math.sin(angle)) /
          (0.16 + 0.35 * hash(i, j, p.seed + 3)),
        b =
          (-dx * Math.sin(angle) + dz * Math.cos(angle)) /
          (0.14 + 0.27 * hash(i, j, p.seed + 4)),
        amplitude = (hash(i, j, p.seed + 5) - 0.45) * 0.34;
      h += amplitude * Math.exp(-(a * a + b * b) * 1.6);
    }
  return fade * (0.22 / (1 + Math.exp(-h / 0.035)));
};
