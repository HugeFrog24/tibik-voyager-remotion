import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { perimeterFenceRoutes } from "./perimeterFenceLayout.ts";
import { pointInGroundPolygon } from "./schoolWestGroundsLayout.ts";
import { foliageSeed } from "./foliageGeometry.ts";
import { trampolineTreesLayout } from "./trampolineTreesLayout.ts";
import type { GroundPoint } from "./sceneTypes.ts";

export type MeadowFlower = {
  id: string;
  position: [number, number, number];
  height: number;
  radius: number;
  form: "daisy" | "cup" | "spire" | "umbel";
  color: string;
  windScale: number;
};
/** Counter-based hash: no evolving RNG state, wall clock or frame dependence. */
const unit = (seed: number, channel: number) => {
  let n = seed ^ Math.imul(channel + 1, 0x9e3779b9);
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const distance = (x: number, z: number, a: GroundPoint, b: GroundPoint) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    length = dx * dx + dz * dz;
  const t = length
    ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / length))
    : 0;
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};

/** User-requested NEW planting inside the separate retained grass-field fence.
 * Tree heights interpolate the nearby 8.69/13.03m DOM-DGM canopy references
 * already used by the approved eastern grove; they are not measured new trees. */
export const hundewieseLayout = (data: NeighborhoodData) => {
  const boundary = perimeterFenceRoutes(data).grassRing;
  const x0 = Math.min(...boundary.map((p) => p[0])),
    x1 = Math.max(...boundary.map((p) => p[0]));
  const z0 = Math.min(...boundary.map((p) => p[1])),
    z1 = Math.max(...boundary.map((p) => p[1]));
  const contained = (x: number, z: number, radius: number) =>
    pointInGroundPolygon(x, z, boundary) &&
    boundary.every(
      (p, i) => distance(x, z, p, boundary[(i + 1) % boundary.length]) > radius,
    );
  const rooted = (x: number, z: number): [number, number, number] => [
    x,
    terrainSurfaceHeight(data, x, z),
    z,
  ];
  const old = [
    ...data.trees,
    ...data.westGroundTrees,
    ...data.perimeterTrees,
    ...(data.approvedTreeAdditions ?? []),
    ...trampolineTreesLayout(data),
  ];
  const trees: {
    id: string;
    position: [number, number, number];
    height: number;
    crownRadius: number;
    color: string;
    windScale: number;
  }[] = [];
  const shrubs: ((typeof trees)[number] & { shrub: true })[] = [];
  const flowers: MeadowFlower[] = [];
  const grid = (
    tag: string,
    spacing: number,
    place: (x: number, z: number, id: string, seed: number) => void,
  ) => {
    for (
      let row = 0, z = z0 + spacing / 2;
      z < z1;
      row++, z += spacing * 0.866
    ) {
      for (
        let col = 0, x = x0 + spacing * (row % 2 ? 1 : 0.5);
        x < x1;
        col++, x += spacing
      ) {
        const id = `hundewiese-${tag}-${row}-${col}`,
          seed = foliageSeed(id);
        place(
          x + (unit(seed, 0) - 0.5) * spacing * 0.58,
          z + (unit(seed, 1) - 0.5) * spacing * 0.58,
          id,
          seed,
        );
      }
    }
  };
  grid("tree", 6.1, (x, z, id, seed) => {
    const crownRadius = 2.85 + unit(seed, 2) * 1.3;
    if (!contained(x, z, crownRadius + 0.65)) return;
    if (old.some((p) => Math.hypot(x - p.position[0], z - p.position[2]) < 3))
      return;
    if (
      trees.some((p) => Math.hypot(x - p.position[0], z - p.position[2]) < 3.8)
    )
      return;
    trees.push({
      id,
      position: rooted(x, z),
      crownRadius,
      height: 8.69 + unit(seed, 3) * 4.34,
      color: ["#718b4e", "#7d9255", "#667f48", "#8a9b61"][seed % 4],
      windScale: 0.85 + unit(seed, 4) * 0.3,
    });
  });
  const trunks = [...old, ...trees];
  grid("shrub", 2.35, (x, z, id, seed) => {
    const crownRadius = 1.12 + unit(seed, 2) * 0.68;
    if (!contained(x, z, crownRadius + 0.2)) return;
    if (
      trunks.some((p) => Math.hypot(x - p.position[0], z - p.position[2]) < 0.7)
    )
      return;
    const patch = foliageSeed(
      `shrub-drift-${Math.floor(x / 8)}-${Math.floor(z / 8)}`,
    );
    shrubs.push({
      id,
      position: rooted(x, z),
      crownRadius,
      height: 0.42 + unit(seed, 3) * (patch % 5 === 0 ? 1.35 : 0.65),
      shrub: true,
      color: ["#74884e", "#607d43", "#83965a"][patch % 3],
      windScale: 0.85 + unit(seed, 4) * 0.25,
    });
  });
  grid("flower", 0.54, (x, z, id, seed) => {
    const radius = 0.075 + unit(seed, 2) * 0.11;
    if (!contained(x, z, radius + 0.19)) return;
    if (
      trunks.some((p) => Math.hypot(x - p.position[0], z - p.position[2]) < 0.3)
    )
      return;
    const patch = foliageSeed(
      `flower-drift-${Math.floor(x / 4.7)}-${Math.floor(z / 4.7)}`,
    );
    const form = (["daisy", "cup", "spire", "umbel"] as const)[
      unit(seed, 4) < 0.7 ? patch % 4 : seed % 4
    ];
    const height =
      { daisy: 0.3, cup: 0.24, spire: 0.7, umbel: 0.48 }[form] +
      unit(seed, 3) *
        { daisy: 0.48, cup: 0.44, spire: 0.55, umbel: 0.58 }[form];
    if (
      shrubs.some(
        (s) =>
          s.height > height &&
          Math.hypot(x - s.position[0], z - s.position[2]) <
            s.crownRadius * 0.48,
      )
    )
      return;
    const palette = [
      "#f0e2ba",
      "#e5bd45",
      "#c777a0",
      "#9b85c1",
      "#6992bf",
      "#d99053",
      "#cf7182",
    ];
    const colorIndex =
      unit(seed, 5) < 0.77 ? patch % palette.length : seed % palette.length;
    flowers.push({
      id,
      position: rooted(x, z),
      height,
      radius,
      form,
      color: palette[colorIndex],
      windScale: 1.1 + unit(seed, 6) * 0.4,
    });
  });
  return { boundary, trees, shrubs, flowers };
};
