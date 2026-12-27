import type { NeighborhoodData } from "../../src/neighborhood/neighborhoodData.ts";
import type { GroundPoint } from "../../src/neighborhood/sceneTypes.ts";
import { northLandscapeLayout } from "../../src/neighborhood/northLandscapeLayout.ts";
import { northLandscapeExclusions } from "../../src/neighborhood/northLandscapeExclusions.ts";
import { westLandscapeLayout } from "../../src/neighborhood/westLandscapeLayout.ts";
import { perimeterFenceRoutes } from "../../src/neighborhood/perimeterFenceLayout.ts";
import { easternStreetPlan } from "../../src/neighborhood/zscherbenerEastStreetLayout.ts";
import {
  SCHOOL_NORTH,
  ENTRANCE_PAVING,
} from "../../src/neighborhood/schoolNorthLayout.ts";
import { groundRectangle } from "../../src/neighborhood/sceneGeometry.ts";
import {
  northSideAccessLayout,
  SIDE_RAMPS,
} from "../../src/neighborhood/northSideAccessLayout.ts";
import { MEDI_MOBIL_SOIL, mediMobilGround } from "../../src/neighborhood/mediMobilLayout.ts";

const cross = (a: GroundPoint, b: GroundPoint, c: GroundPoint) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Close the nearly rectangular source wall loops, including their surveyed skew.
 * This uses wall feet, not roof bounds or an ideal school grid. */
const courtyardOutline = (
  data: NeighborhoodData,
  id: string,
): GroundPoint[] => {
  const points = data.schoolCourtyardFacades
    .filter((p) => p.courtyard === id)
    .flatMap((p) => p.points.map(([x, , z]): GroundPoint => [x, z]))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (values: GroundPoint[]) => {
    const result: GroundPoint[] = [];
    for (const p of values) {
      while (
        result.length > 1 &&
        cross(result.at(-2)!, result.at(-1)!, p) <= 1e-8
      )
        result.pop();
      result.push(p);
    }
    return result.slice(0, -1);
  };
  return [...half(points), ...half([...points].reverse())];
};

const northWorld = ([x, z]: GroundPoint): GroundPoint => {
  const c = Math.cos(SCHOOL_NORTH.yaw),
    s = Math.sin(SCHOOL_NORTH.yaw);
  return [
    SCHOOL_NORTH.origin[0] + c * x + s * z,
    SCHOOL_NORTH.origin[2] - s * x + c * z,
  ];
};

export const campusCoverageInput = (data: NeighborhoodData) => {
  const originalGrass = [
    ...northLandscapeLayout(data).lawns.map((p) => p.polygon),
    ...westLandscapeLayout(data).grass,
  ];
  const exclusions = northLandscapeExclusions(data);
  const street = easternStreetPlan(data);
  const ring = perimeterFenceRoutes(data).schoolRing;
  const northWalk = street.walks.find(
    (p) => p.id === "main-walk--1--57",
  )!.polygon;
  const landwardEdge = northWalk.slice(northWalk.length / 2).reverse();
  const atX = (x: number): GroundPoint => {
    const i = landwardEdge.findIndex((p, i) => i > 0 && p[0] >= x);
    const index = i < 1 ? 1 : i;
    const a = landwardEdge[index - 1],
      b = landwardEdge[index];
    return [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
  };
  const west = ring[5],
    east = ring[3];
  const southVerge: GroundPoint[] = [
    west,
    ring[4],
    east,
    atX(east[0]),
    ...landwardEdge.filter(([x]) => x > west[0] && x < east[0]).reverse(),
    atX(west[0]),
  ];
  const courtyards = [
    "north-west",
    "north-east",
    "south-west",
    "south-east",
  ].map((id) => ({ id, polygon: courtyardOutline(data, id) }));
  // The front wing is recessed behind the portal. Its visible setback is not
  // a roof-footprint lawn exclusion. Preserve all actual pads, beds and walls.
  const northSetback = groundRectangle(
    SCHOOL_NORTH.westEnd,
    SCHOOL_NORTH.eastEnd,
    ENTRANCE_PAVING.sidewalkBack,
    SCHOOL_NORTH.wallZ,
  ).map(northWorld);
  const key = (p: GroundPoint[]) =>
    p.map((v) => v.map((n) => n.toFixed(8)).join(",")).join(";");
  const roofKeys = new Set(
    data.buildings.flatMap((b) => {
      const result: string[] = [];
      for (let i = 0; i < b.roofs.length; i += 9)
        result.push(
          key([
            [b.roofs[i], b.roofs[i + 2]],
            [b.roofs[i + 3], b.roofs[i + 5]],
            [b.roofs[i + 6], b.roofs[i + 8]],
          ]),
        );
      return result;
    }),
  );
  // Omit roof projections only inside this explicit front setback; pads, beds,
  // wall feet and the lower access remain reserved.
  const noRoofs = exclusions.filter((p) => !roofKeys.has(key(p)));
  const ramp = northSideAccessLayout(data);
  const rampFootprint = groundRectangle(
    SIDE_RAMPS.lowLeft - 0.1,
    SIDE_RAMPS.highRight + 0.1,
    -0.2,
    SIDE_RAMPS.length + 0.05,
  ).map(([u, out]): GroundPoint => {
    const p = ramp.world(u, out);
    return [p.x, p.z];
  });
  // Retained DOP20 shows hardstanding along the western service/Aula edge.
  // Preserve the lowered access and existing raised terrace rather than grassing them.
  const servicePavingTargets = [groundRectangle(-21.5, -10.4, -35, 1.3)];
  return {
    courtyards,
    courtyardCuts: [...originalGrass, ...exclusions],
    servicePavingTargets,
    serviceCuts: [...originalGrass, ...exclusions, rampFootprint],
    grassTargets: [ring.slice(0, -1), southVerge,
      // Source-backed verge between the retained garden boundary and the
      // existing Am Gastronom lane; preserve its actual road and parking pads.
      groundRectangle(-74, -66, -37.9, 45.4),
    ],
    grassCuts: [
      ...exclusions,
      ...originalGrass,
      ...courtyards.map((p) => p.polygon),
      ...street.roads.map((p) => p.polygon),
      ...street.walks.map((p) => p.polygon),
      ...street.kerbs.map((p) => p.polygon),
      MEDI_MOBIL_SOIL, ...mediMobilGround(data).map((p) => p.polygon),
      rampFootprint,
      ...servicePavingTargets,
    ],
    northSetback,
    northCuts: [
      ...noRoofs,
      ...originalGrass,
      rampFootprint,
      ...servicePavingTargets,
    ],
    southVerge,
  };
};
