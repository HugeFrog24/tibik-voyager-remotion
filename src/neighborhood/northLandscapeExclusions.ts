import { katharinenStreetLayout } from "./katharinenStreetLayout.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import { westPavingZones, WEST_SAND_AREAS } from "./schoolWestGroundsLayout.ts";
import { schoolCirculationLayout } from "./schoolCirculationLayout.ts";
import { runningTrackLayout } from "./runningTrackLayout.ts";
import { sportsFieldDetailsLayout } from "./sportsFieldDetailsLayout.ts";
import {
  RED_GRAVEL_COURT,
  SPORTS_TABLE_PAD,
  sportsLayout,
} from "./schoolSportsLayout.ts";
import {
  SCHOOL_NORTH,
  ENTRANCE_PAVING,
  NORTH_SIDE_ACCESS,
  NORTH_BIKE_PARKING,
  schoolNorthLayout,
} from "./schoolNorthLayout.ts";
import { balanceSurfacePolygon } from "./balancePlaygroundLayout.ts";
import { PLAY_HILLS } from "./playHillsLayout.ts";
import {
  WEST_PLANTERS,
  planterPoint,
  markedFlowerBedLayout,
} from "./schoolWestGardenLayout.ts";
import { NEST_SANDBOXES } from "./nestSwingLayout.ts";
import { benchGroveGroundPolygons } from "./benchGroveLayout.ts";
import { APRON_SHRUB_POLYGON } from "./apronGardenLayout.ts";
import { reservedFanBedPolygon } from "./fanBenchLayout.ts";
import { courtyardPanels, courtyardEntrance } from "./schoolCourtyardLayout.ts";
import { northAlternativeEntranceLayout } from "./northAlternativeEntranceLayout.ts";
import { northSideAccessLayout } from "./northSideAccessLayout.ts";
import { eastPanels, gymEntranceStairsLayout } from "./schoolEastLayout.ts";
import { northBackgroundPaths } from "./northBackgroundLayout.ts";
import { sportsCornerGardenLayout } from "./sportsCornerGardenLayout.ts";
import { perimeterFenceRoutes } from "./perimeterFenceLayout.ts";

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
const northWorld = ([x, z]: GroundPoint): GroundPoint => [
  SCHOOL_NORTH.origin[0] +
    Math.cos(SCHOOL_NORTH.yaw) * x +
    Math.sin(SCHOOL_NORTH.yaw) * z,
  SCHOOL_NORTH.origin[2] -
    Math.sin(SCHOOL_NORTH.yaw) * x +
    Math.cos(SCHOOL_NORTH.yaw) * z,
];

/** Actual modeled surface footprints, plus image-interpreted context walks.
 * These cut the NEW lawn layer only; original geometry is never removed. */
export const northLandscapeExclusions = (
  data: NeighborhoodData,
  includePlantingSurfaces = true,
): GroundPoint[][] => {
  const c = schoolCirculationLayout(data),
    s = sportsLayout(data),
    f = sportsFieldDetailsLayout();
  const e = ENTRANCE_PAVING,
    n = NORTH_SIDE_ACCESS,
    b = NORTH_BIKE_PARKING;
  const street=katharinenStreetLayout(data);
  const polygons: GroundPoint[][] = [
    ...westPavingZones().map((p) => p.polygon),
    ...c.patches.map((p) => p.polygon),
    ...c.junctions.map((p) => p.polygon),
    ...c.junctionPads.map((p) => p.polygon),
    ...runningTrackLayout().surfaces.map((p) => p.polygon),
    RED_GRAVEL_COURT.field,
    s.court,
    SPORTS_TABLE_PAD,
    s.runwayPath,
    f.runway,
    f.pit,
    ...f.pitBorder,
    f.trampoline.footprint,
    ...WEST_SAND_AREAS.map((p) => p.polygon),
    ...NEST_SANDBOXES,
    balanceSurfacePolygon(),
    ...(includePlantingSurfaces
      ? [
          ...benchGroveGroundPolygons(),
          APRON_SHRUB_POLYGON,
          sportsCornerGardenLayout(data).soil,
          reservedFanBedPolygon(),
          markedFlowerBedLayout(data).polygon,
        ]
      : []),
    ...WEST_PLANTERS.map((p) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([x, z]) =>
        planterPoint(p, x * (p.length / 2 + 0.04), z * (p.width / 2 + 0.04)),
      ),
    ),
    rectangle(
      PLAY_HILLS.boundsX[0],
      PLAY_HILLS.center[1] - PLAY_HILLS.size[1] / 2,
      PLAY_HILLS.boundsX[1],
      PLAY_HILLS.center[1] + PLAY_HILLS.size[1] / 2,
    ),
    rectangle(-16.2, 0.45, -8.45, 5.99),
    rectangle(-12.3, 12.6, -11.3, 13.6),
    rectangle(-22.7, -37.8, -17.5, -33.35),
    ...(includePlantingSurfaces ? [perimeterFenceRoutes(data).grassRing] : []),
    rectangle(-14.35, 31.25, -10.65, 35.05),
    rectangle(-6.95, 31.25, -3.25, 35.05),
    rectangle(-26, e.sidewalkFront - 0.15, 30, e.sidewalkBack).map(northWorld),
    rectangle(n.leftX, n.frontZ, n.rightX, n.backZ).map(northWorld),
    rectangle(-4.25, e.sidewalkBack, 4.25, -3.4).map(northWorld),
    ...b.centersX.map((x) =>
      rectangle(
        x - b.padHalfWidth,
        b.padFrontZ,
        x + b.padHalfWidth,
        b.padBackZ,
      ).map(northWorld),
    ),
    ...[-16.6, -10, 10.3, 14.5, 30.5].map((x) =>
      rectangle(x - 0.39, -8.7, x + 0.39, 2.05).map(northWorld),
    ),
    ...schoolNorthLayout(() => 0).walls.map((b) =>
      rectangle(
        b.position[0] - b.scale[0] / 2,
        b.position[2] - b.scale[2] / 2,
        b.position[0] + b.scale[0] / 2,
        b.position[2] + b.scale[2] / 2,
      ).map(northWorld),
    ),
    // Northern context: public roadway/parking, childcare drives and the visible play pad.
    [
      [-30, -101],
      [199, -108],
      [199, -92],
      [-30, -87],
    ],
    rectangle(78.8, -150, 82.8, -102),
    ...northBackgroundPaths().filter((p) => p.kind === "paved").map((p) => p.polygon),
    [
      [115, -147],
      [119, -147],
      [119, -119],
      [130, -108],
      [127, -107],
      [115, -118],
    ],
    rectangle(111, -127, 118, -121),
  ];
  const alt = northAlternativeEntranceLayout(data),
    ramp = northSideAccessLayout(data);
  const panelWorld =
    (p: typeof alt.panel) =>
    ([u, out]: GroundPoint): GroundPoint => [
      p.origin.x + p.tangent.x * u + p.normal.x * out,
      p.origin.z + p.tangent.z * u + p.normal.z * out,
    ];
  polygons.push(
    rectangle(
      alt.panel.bounds.left + 0.1,
      1.48,
      alt.panel.bounds.right - 0.1,
      9.3,
    ).map(panelWorld(alt.panel)),
  );
  polygons.push(
    rectangle(-4.05, 12, 0.05, 13.4).map((p) => {
      const q = ramp.world(...p);
      return [q.x, q.z];
    }),
  );
  for (const [model, world] of [
    [alt, panelWorld(alt.panel)],
    [ramp, panelWorld(ramp.panel)],
    ...eastPanels(data)
      .filter((p) => p.source.profile === "gym-hall")
      .map((p) => [gymEntranceStairsLayout(p, data), panelWorld(p)] as const),
  ] as const) {
    for (const b of model.boxes)
      polygons.push(
        rectangle(
          b.position[0] - b.scale[0] / 2,
          b.position[2] - b.scale[2] / 2,
          b.position[0] + b.scale[0] / 2,
          b.position[2] + b.scale[2] / 2,
        ).map(world),
      );
  }
  for (const [a, n, b, s] of [
    [-10.4, 30.2, -7.2, 33.4],
    [-9.45, 27.7, -8.15, 30.2],
    [-7.5, 30.7, -2.7, 31.25],
    [-7.5, 35.05, -2.7, 35.6],
    [-7.5, 31.25, -6.95, 35.05],
    [-3.25, 31.25, -2.7, 35.05],
  ])
    polygons.push(rectangle(a, n, b, s));
  for (const p of courtyardPanels(data.schoolCourtyardFacades, data)) {
    const entry = courtyardEntrance(p, data);
    if (!entry) continue;
    const half = entry.width / 2 + 0.12;
    polygons.push(
      rectangle(
        entry.center - half,
        -entry.recess,
        entry.center + half,
        1.8,
      ).map(([u, out]) => [
        p.origin.x + p.tangent.x * u + p.normal.x * out,
        p.origin.z + p.tangent.z * u + p.normal.z * out,
      ]),
    );
  }
  // Source roof triangles preserve the four courtyard holes, unlike building bounds.
  for (const building of data.buildings)
    for (let i = 0; i < building.roofs.length; i += 9) {
      const a = building.roofs.slice(i, i + 9);
      const p: GroundPoint[] = [
        [a[0], a[2]],
        [a[3], a[5]],
        [a[6], a[8]],
      ];
      if (
        Math.abs(
          (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) -
            (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]),
        ) > 1e-7
      )
        polygons.push(p);
    }
  // Apply the long frontage road after the finer campus cuts to avoid
  // repeatedly splitting its long triangulation edges through every lawn.
  polygons.push(street.road,street.parking,...street.walks);
  return polygons;
};
