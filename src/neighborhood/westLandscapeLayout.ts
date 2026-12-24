import { blocksSouthGate } from "./schoolGateLayout.ts";
import { ShapeUtils, Vector2 } from "three";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import { WEST_PLANTERS, planterPoint } from "./schoolWestGardenLayout.ts";
import {
  pointInGroundPolygon,
  westPavingZones,
  WEST_SAND_AREAS,
} from "./schoolWestGroundsLayout.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import { NEST_SWING, NEST_SANDBOXES } from "./nestSwingLayout.ts";
import { schoolCirculationLayout } from "./schoolCirculationLayout.ts";
import { pathRectangle } from "./schoolPathTheme.ts";

const cross = (a: GroundPoint, b: GroundPoint, p: GroundPoint) =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const half = (
  polygon: GroundPoint[],
  a: GroundPoint,
  b: GroundPoint,
  orientation: number,
  inside: boolean,
) => {
  const out: GroundPoint[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i],
      q = polygon[(i + 1) % polygon.length],
      dp = orientation * cross(a, b, p),
      dq = orientation * cross(a, b, q);
    if (inside ? dp >= -1e-8 : dp <= 1e-8) out.push(p);
    if (dp > 0 !== dq > 0) {
      const t = dp / (dp - dq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
};
const area = (polygon: GroundPoint[]) =>
  Math.abs(
    polygon.reduce((s, p, i) => {
      const q = polygon[(i + 1) % polygon.length];
      return s + p[0] * q[1] - q[0] * p[1];
    }, 0),
  ) / 2;
const bounds = (p: GroundPoint[]) => [
  Math.min(...p.map((p) => p[0])),
  Math.min(...p.map((p) => p[1])),
  Math.max(...p.map((p) => p[0])),
  Math.max(...p.map((p) => p[1])),
];
const triangles = (p: GroundPoint[]): GroundPoint[][] =>
  ShapeUtils.triangulateShape(
    p.map((p) => new Vector2(...p)),
    [],
  ).map((t) => t.map((i) => p[i]));
const subtract = (subject: GroundPoint[], obstacle: GroundPoint[]) => {
  const a = bounds(subject),
    b = bounds(obstacle);
  if (a[2] <= b[0] || a[0] >= b[2] || a[3] <= b[1] || a[1] >= b[3])
    return [subject];
  const orientation =
    cross(obstacle[0], obstacle[1], obstacle[2]) >= 0 ? 1 : -1;
  const result: GroundPoint[][] = [];
  let remaining = subject;
  for (let i = 0; i < obstacle.length && remaining.length >= 3; i++) {
    const p = obstacle[i],
      q = obstacle[(i + 1) % obstacle.length],
      outside = half(remaining, p, q, orientation, false);
    if (outside.length >= 3 && area(outside) > 1e-6) result.push(outside);
    remaining = half(remaining, p, q, orientation, true);
  }
  return result;
};

const westLandscapeExclusions = (data: NeighborhoodData): GroundPoint[][] => [
  ...westPavingZones().flatMap((p) =>
    p.role === "junction"
      ? ShapeUtils.triangulateShape(
          p.polygon.map((v) => new Vector2(...v)),
          [],
        ).map((t) => t.map((i) => p.polygon[i]))
      : [p.polygon],
  ),
  ...schoolCirculationLayout(data).routes.map((r) =>
    pathRectangle(r.a, r.b, r.width),
  ),
  schoolCirculationLayout(data).gateApron,
  ...WEST_SAND_AREAS.map((p) => p.polygon),
  ...NEST_SANDBOXES,
  ...WEST_PLANTERS.map((b) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, z]) =>
      planterPoint(b, x * (b.length / 2 + 0.04), z * (b.width / 2 + 0.04)),
    ),
  ),
  ...data.buildings
    .filter(
      (b) =>
        b.bounds[0] < -16 &&
        b.bounds[2] > -72 &&
        b.bounds[1] < 46 &&
        b.bounds[3] > -35,
    )
    .map((b) => {
      const [l, n, r, s] = b.bounds;
      return [
        [l - 0.1, n - 0.1],
        [r + 0.1, n - 0.1],
        [r + 0.1, s + 0.1],
        [l - 0.1, s + 0.1],
      ] as GroundPoint[];
    }),
  // Preserve the already modeled north entrance approach and the west service edge.
  [
    [-28, -38],
    [-14, -38],
    [-14, -26],
    [-28, -26],
  ],
];

export const westLandscapeLayout = (data: NeighborhoodData) => {
  const exclusions = westLandscapeExclusions(data),
    obstacles = exclusions.flatMap(triangles);
  let grass = triangles(data.westGrassBoundary);
  for (const obstacle of obstacles)
    grass = grass.flatMap((p) => subtract(p, obstacle));
  const isGrass = (x: number, z: number) =>
    pointInGroundPolygon(x, z, data.westGrassBoundary) &&
    !exclusions.some((p) => pointInGroundPolygon(x, z, p));
  const trees = data.westGroundTrees.filter(
    (t) =>
      !blocksSouthGate(t.position[0], t.position[2], t.crownRadius) &&
      !NEST_SWING.removedTreeIds.includes(t.id) &&
      isGrass(t.position[0], t.position[2]),
  );
  return { grass, trees, isGrass };
};
