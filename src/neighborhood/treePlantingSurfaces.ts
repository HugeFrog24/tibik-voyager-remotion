import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import { pointInGroundPolygon } from "./schoolWestGroundsLayout.ts";
import { northLandscapeExclusions } from "./northLandscapeExclusions.ts";
import { NORTH_LAWN_REGIONS } from "./northLandscapeRegistration.ts";
import { perimeterFenceRoutes } from "./perimeterFenceLayout.ts";
import {
  northParkingGroundLayout,
  northParkingSoilIslands,
} from "./northParkingLayout.ts";
import { easternStreetPlan } from "./zscherbenerEastStreetLayout.ts";
import { benchGroveGroundPolygons } from "./benchGroveLayout.ts";
import { APRON_SHRUB_POLYGON } from "./apronGardenLayout.ts";
import { westHallLayout, WEST_HALL } from "./westHallLayout.ts";
import { aulaWorldPoint } from "./aulaLayout.ts";
import { aulaTerraceLayout, westPanels } from "./schoolWestLayout.ts";

import { treeRootRadius } from "./foliageGeometry.ts";
import { residentialMedianSoil } from "./residentialForecourtLayout.ts";
import { MEDI_MOBIL_SOIL, mediMobilGround } from "./mediMobilLayout.ts";
import { NORTH_BACKGROUND_REGION } from "./northBackgroundLayout.ts";
import { campusCoverage } from "./campusCoverageLayout.ts";

type Plant = {
  id: string;
  position: readonly [number, number, number];
  crownRadius: number;
  shrub?: boolean;
};
type Surface = { id: string; polygon: GroundPoint[]; bounds?: number[] };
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
const distance = (x: number, z: number, polygon: GroundPoint[]) =>
  Math.min(
    ...polygon.map((a, i) => {
      const b = polygon[(i + 1) % polygon.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1];
      const t = Math.max(
        0,
        Math.min(
          1,
          ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1),
        ),
      );
      return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    }),
  );
const catalogues = new WeakMap<
  NeighborhoodData,
  ReturnType<typeof makeCatalogue>
>();
const makeCatalogue = (data: NeighborhoodData) => {
  const rings = perimeterFenceRoutes(data),
    street = easternStreetPlan(data);
  const soft: Surface[] = [
    {
      id: "northern background grass and worn soil",
      polygon: NORTH_BACKGROUND_REGION,
    },
    { id: "Medi mobil garden soil", polygon: MEDI_MOBIL_SOIL },
    { id: "residential median soil", polygon: residentialMedianSoil(data) },
    { id: "west lawn", polygon: data.westGrassBoundary },
    { id: "Hundewiese grass", polygon: rings.grassRing },
    ...NORTH_LAWN_REGIONS.map((r) => ({ id: r.id, polygon: r.polygon })),
    // Continuous DOP20 grass belts across the seams of the smaller lawn tiles.
    // Track, courts and sidewalks are still subtracted by the hard catalogue.
    { id: "sports grass infield", polygon: rectangle(61, -36, 108, 36) },
    { id: "south fence grass belt", polygon: rectangle(-15, 40, 112, 46) },
    ...northParkingSoilIslands().map((polygon, i) => ({
      id: `parking soil island ${i}`,
      polygon,
    })),
    ...benchGroveGroundPolygons().map((polygon, i) => ({
      id: `grove soil ${i}`,
      polygon,
    })),
    { id: "apron soil", polygon: APRON_SHRUB_POLYGON },
    // DOP20 interpreted western garden belts. No fallback to arbitrary terrain.
    { id: "western garden belt", polygon: rectangle(-188.5, -94, -161, 2) },
    { id: "western garden east lawn", polygon: rectangle(-161, -74, -118, 2) },
  ];
  const hard: Surface[] = [
    ...campusCoverage.courtyardPaving.map((p) => ({
      id: `inner courtyard paving ${p.id}`,
      polygon: p.polygon,
    })),
    ...campusCoverage.servicePaving.map((polygon, i) => ({
      id: `western service paving ${i}`,
      polygon,
    })),
    ...mediMobilGround(data).map((p) => ({
      id: `Medi mobil ${p.id}`,
      polygon: p.polygon,
    })),
    ...northLandscapeExclusions(data, false).map((polygon, i) => ({
      id: `modeled surface ${i}`,
      polygon,
    })),
    ...northParkingGroundLayout().map((p) => ({
      id: `parking ${p.id}`,
      polygon: p.polygon,
    })),
    ...[...street.roads, ...street.walks, ...street.kerbs].map((p) => ({
      id: `street ${p.id}`,
      polygon: p.polygon,
    })),
    { id: "western play court", polygon: rectangle(-158, -95, -116, -76) },
  ];
  for (const p of westPanels(data).filter((p) => p.source.profile === "aula"))
    for (const b of aulaTerraceLayout(p, data).boxes) {
      const polygon = rectangle(
        b.position[0] - b.scale[0] / 2,
        b.position[2] - b.scale[2] / 2,
        b.position[0] + b.scale[0] / 2,
        b.position[2] + b.scale[2] / 2,
      ).map(
        ([u, out]): GroundPoint => [
          p.origin.x + p.tangent.x * u + p.normal.x * out,
          p.origin.z + p.tangent.z * u + p.normal.z * out,
        ],
      );
      hard.push({ id: "Aula terrace/stairs", polygon });
    }
  // Outside the modeled school, retained OSM roads/footways provide additional
  // conservative hard-surface corridors. Widths are estimates, not surveys.
  const widths: Record<string, number> = {
    secondary: 9,
    tertiary: 8,
    residential: 6,
    service: 4,
    living_street: 5,
    footway: 1.6,
    steps: 1.6,
  };
  const context = data.paths.flatMap((path) => {
    const w = widths[path.kind];
    if (!w) return [];
    return path.points.slice(1).map((b, i) => {
      const a = path.points[i],
        dx = b[0] - a[0],
        dz = b[2] - a[2],
        n = Math.hypot(dx, dz) || 1;
      const x = ((-dz / n) * w) / 2,
        z = ((dx / n) * w) / 2;
      return {
        id: `OSM ${path.kind} ${path.id}`,
        polygon: [
          [a[0] + x, a[2] + z],
          [b[0] + x, b[2] + z],
          [b[0] - x, b[2] - z],
          [a[0] - x, a[2] - z],
        ] as GroundPoint[],
      };
    });
  });
  const h = westHallLayout(data);
  const pot = aulaWorldPoint(h.r, [h.west + 0.32, 0.455, WEST_HALL.plant.z]);
  const bounded = (p: Surface): Surface => ({
    ...p,
    bounds: [
      Math.min(...p.polygon.map((a) => a[0])),
      Math.min(...p.polygon.map((a) => a[1])),
      Math.max(...p.polygon.map((a) => a[0])),
      Math.max(...p.polygon.map((a) => a[1])),
    ],
  });
  return {
    soft,
    hard: hard.map(bounded),
    context: context.map(bounded),
    rings,
    pot,
  };
};

/** Fail closed: the complete root disk must occupy known grass/dirt and avoid
 * every hard footprint, even thin paving slivers. Pot soil is height-aware. */
export const treePlantingIssue = (
  data: NeighborhoodData,
  tree: Plant,
): string | null => {
  const [x, y, z] = tree.position,
    r = treeRootRadius(tree.crownRadius);
  if (![x, y, z, r].every(Number.isFinite) || tree.crownRadius <= 0)
    return "invalid root dimensions";
  let c = catalogues.get(data);
  if (!c) {
    c = makeCatalogue(data);
    catalogues.set(data, c);
  }
  if (tree.id === "west-hall-potted-ficus") {
    return Math.hypot(x - c.pot.x, z - c.pot.z) + r <= 0.218 &&
      Math.abs(y - c.pot.y) <= 0.018
      ? null
      : "outside hallway pot soil";
  }
  // Retained source roots include centimetre-rounded/bilinear DGM samples.
  // Allow that existing <=10cm discrepancy, never an arbitrary elevated root.
  if (Math.abs(y - terrainSurfaceHeight(data, x, z)) > 0.1)
    return "root is not at the ground soil elevation";
  const hit = (p: Surface) => {
    const b = p.bounds;
    if (b && (x + r < b[0] || z + r < b[1] || x - r > b[2] || z - r > b[3]))
      return false;
    return (
      pointInGroundPolygon(x, z, p.polygon) || distance(x, z, p.polygon) <= r
    );
  };
  const obstacle = c.hard.find(hit);
  if (obstacle) return obstacle.id;
  const campus =
    pointInGroundPolygon(x, z, c.rings.schoolRing) ||
    pointInGroundPolygon(x, z, c.rings.grassRing);
  const soilIsland = c.soft.some(
    (p) =>
      p.id.startsWith("parking soil island") &&
      pointInGroundPolygon(x, z, p.polygon) &&
      distance(x, z, p.polygon) >= r,
  );
  if (!campus && !soilIsland) {
    const road = c.context.find(hit);
    if (road) return road.id;
  }
  return c.soft.some(
    (p) =>
      pointInGroundPolygon(x, z, p.polygon) && distance(x, z, p.polygon) >= r,
  )
    ? null
    : "unknown surface or insufficient grass/dirt root clearance";
};
