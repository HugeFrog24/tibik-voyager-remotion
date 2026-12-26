import {
  groundTriangles as triangles,
  subtractGroundPolygon as subtract,
} from "./groundPolygonDifference.ts";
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
import { easternStreetPlan } from "./zscherbenerEastStreetLayout.ts";
import { mediMobilGround } from "./mediMobilLayout.ts";
import { plantedTreePose } from "./treeRootCorrections.ts";

const westLandscapeExclusions = (data: NeighborhoodData): GroundPoint[][] => {
  const street = easternStreetPlan(data);
  return [
    // The original rectangular lawn predates the curved Am Gastronom mouth and
    // pavilion access road. Cut their actual footprints out of turf AND tufts;
    // height/depth bias cannot resolve two competing surface owners reliably.
    ...[
      ...street.roads,
      ...street.walks,
      ...street.kerbs,
      ...mediMobilGround(data),
    ].map((p) => p.polygon),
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
};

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
      // The registered access-road tree already has a render-only soil-root
      // correction. Test its planted root, while retaining the source record.
      (() => {
        const p = plantedTreePose(data, { ...t, id: `west-${t.id}` }).position;
        return isGrass(p[0], p[2]);
      })(),
  );
  return { grass, trees, isGrass };
};
