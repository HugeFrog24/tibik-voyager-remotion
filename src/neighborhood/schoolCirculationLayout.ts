import type { NeighborhoodData } from "./neighborhoodData.ts";
import { southEntrances, southPanels } from "./schoolSouthLayout.ts";
import {
  pathRectangle,
  themePathStrip,
  type PathPoint,
} from "./schoolPathTheme.ts";
import { SOUTH_CAR_GATE } from "./schoolGateLayout.ts";

/** Image-interpreted frontage routes; do not alter the surveyed building or terrain. */
export const schoolCirculationLayout = (data: NeighborhoodData) => {
  const panel = southPanels(data).find(
    (p) => p.source.profile === "teaching-front",
  )!;
  const world = (u: number, out: number): PathPoint => {
    const p = panel.origin
      .clone()
      .addScaledVector(panel.tangent, u)
      .addScaledVector(panel.normal, out);
    return [p.x, p.z];
  };
  const a = world(panel.bounds.left, 1.8),
    b = world(panel.bounds.right, 1.8);
  const routes = [
    { id: "south frontage", a, b, width: 2.2 },
    {
      id: "southwest connection",
      a: [-20, 27.0] as PathPoint,
      b: a,
      width: 2.2,
    },
    { id: "southeast corner", a: b, b: [54.6, b[1]] as PathPoint, width: 2.2 },
    {
      id: "east frontage",
      a: [54.6, b[1]] as PathPoint,
      b: [54.6, -26.0] as PathPoint,
      width: 2.2,
    },
    {
      id: "south gate approach",
      a: [SOUTH_CAR_GATE.driveCenterX, SOUTH_CAR_GATE.flareNorthZ] as PathPoint,
      b: [
        SOUTH_CAR_GATE.driveCenterX,
        SOUTH_CAR_GATE.approachNorthZ,
      ] as PathPoint,
      width: SOUTH_CAR_GATE.driveWidth,
    },
  ];
  // Later user correction: move the complete vehicle route east, clear of the
  // crossing and fixed bench/sandboxes, and connect it to the yard cross-path.
  const c = SOUTH_CAR_GATE;
  const gateApron: PathPoint[] = [
    [c.driveCenterX - c.driveWidth / 2, c.flareNorthZ],
    [c.driveCenterX + c.driveWidth / 2, c.flareNorthZ],
    [c.centerX + c.width / 2, c.gateZ],
    [c.centerX - c.width / 2, c.gateZ],
  ];
  const approaches = southEntrances(panel, data).map((entry) => [
    world(entry.center - entry.width / 2 - 0.12, -entry.recess),
    world(entry.center + entry.width / 2 + 0.12, -entry.recess),
    world(entry.center + entry.width / 2 + 0.12, 2.1),
    world(entry.center - entry.width / 2 - 0.12, 2.1),
  ]);
  return {
    routes,
    gateApron,
    patches: [
      ...routes.flatMap((r) =>
        themePathStrip(pathRectangle(r.a, r.b, r.width), 0),
      ),
      ...themePathStrip(gateApron, 0),
      ...approaches.flatMap((p) => themePathStrip(p, 0)),
    ],
  };
};
