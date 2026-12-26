import type { NeighborhoodData } from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import { groundPolygonRemainder } from "./groundPolygonDifference.ts";
import { pathRectangle } from "./schoolPathTheme.ts";

/** Local completion of the opening drone's remaining northern strip. Boundaries
 * are interpreted from the retained 20cm orthophoto, not a finished-ground survey.
 * +X=east, +Z=south; DOP pixels=(point+250)*5. Keep original survey arrays intact. */
export const NORTH_BACKGROUND_REGION: GroundPoint[] = [
  [136, -153],
  [166, -153],
  [166, -119.2],
  [165.2, -118.5],
  [165.2, -109.4],
  [136, -109.4],
];

/** OSM30736845 identifies the route; visible DOP20 edges refine its northern
 * axis/1.9m width, returning to the retained OSM street join under the canopy.
 * The western branch matches OSM1092891007. These are public gray
 * paving, distinct from the school's red-edged courtyard paths. */
const NORTH_BACKGROUND_FORMAL = [
  [144.28, -153, 1.9],
  [144.65, -137, 1.9],
  [146.769, -101.8, 2.2],
] as const;

/** Separate, visibly worn diagonal shortcut. Raw image-centre picks; the first
 * short join is tree-hidden and conservatively connects to the formal footpath.
 * Width varies rather than turning a desire line into a uniform concrete road. */
const NORTH_BACKGROUND_SHORTCUT = [
  [1977, 565, 0.85],
  [1998, 600, 0.95],
  [2024, 629, 1.15],
  [2041, 653, 1.25],
  [2053, 680, 1.15],
  [2066, 703, 1.35],
] as const;

const ribbon = (
  points: readonly (readonly [number, number, number])[],
): GroundPoint[] => {
  const nodes = points.map(([x, z, width]) => ({
    point: [x, z] as GroundPoint,
    width,
  }));
  const left: GroundPoint[] = [],
    right: GroundPoint[] = [];
  nodes.forEach(({ point: p, width }, i) => {
    const a = nodes[Math.max(0, i - 1)].point,
      b = nodes[Math.min(nodes.length - 1, i + 1)].point,
      n = Math.hypot(b[0] - a[0], b[1] - a[1]),
      dx = ((-(b[1] - a[1]) / n) * width) / 2,
      dz = (((b[0] - a[0]) / n) * width) / 2;
    left.push([p[0] + dx, p[1] + dz]);
    right.push([p[0] - dx, p[1] - dz]);
  });
  return [...left, ...right.reverse()];
};

export const northBackgroundPaths = () => [
  {
    id: "north-south-footpath",
    kind: "paved" as const,
    polygon: ribbon(NORTH_BACKGROUND_FORMAL),
  },
  {
    id: "western-footpath-branch",
    kind: "paved" as const,
    polygon: pathRectangle([136, -147.608], [144.657, -147.572], 2.0),
  },
  {
    id: "shortcut-parking-throat",
    kind: "paved" as const,
    polygon: pathRectangle([163.2, -109.8], [163.3, -102.4], 1.7),
  },
  {
    id: "diagonal-worn-shortcut",
    kind: "soil" as const,
    polygon: ribbon(
      NORTH_BACKGROUND_SHORTCUT.map(([u, v, width]) => [
        u / 5 - 250,
        v / 5 - 250,
        width,
      ]),
    ),
  },
];

export const northBackgroundLayout = (data: NeighborhoodData) => {
  // Source roof projections are already the project's conservative ground guard.
  // Limit work to this pocket; no original wall/roof/terrain vertex is replaced.
  const roofs: GroundPoint[][] = [];
  for (const b of data.buildings) {
    if (
      b.bounds[0] > 168 ||
      b.bounds[2] < 135 ||
      b.bounds[1] > -101 ||
      b.bounds[3] < -154
    )
      continue;
    for (let i = 0; i < b.roofs.length; i += 9)
      roofs.push([
        [b.roofs[i], b.roofs[i + 2]],
        [b.roofs[i + 3], b.roofs[i + 5]],
        [b.roofs[i + 6], b.roofs[i + 8]],
      ]);
  }
  const paths = northBackgroundPaths(),
    surfaces: { id: string; kind: "paved" | "soil"; polygon: GroundPoint[] }[] =
      [];
  // One owner per square metre at joins: no coplanar overlapping path meshes.
  paths.forEach((p, i) => {
    for (const polygon of groundPolygonRemainder(
      [p.polygon],
      [...roofs, ...paths.slice(0, i).map((q) => q.polygon)],
    ))
      surfaces.push({ ...p, polygon });
  });
  const lawns = groundPolygonRemainder(
    [NORTH_BACKGROUND_REGION],
    [...roofs, ...paths.map((p) => p.polygon)],
  );
  return { paths, surfaces, lawns };
};
