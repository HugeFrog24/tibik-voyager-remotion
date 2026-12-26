import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint, FoliagePlant } from "./sceneTypes.ts";
import { easternStreetPlan } from "./zscherbenerEastStreetLayout.ts";
import {
  parkedVehicleLayout,
  type ParkedVehicleSite,
} from "./parkingVehiclePlacement.ts";
import {
  RESIDENTIAL_CAR_ANCHORS,
  RESIDENTIAL_REFUSE_CENTERS,
} from "./residentialForecourtAnchors.ts";
import { pointInGroundPolygon } from "./schoolWestGroundsLayout.ts";

const residentialParkingLayout = (data: NeighborhoodData) =>
  parkedVehicleLayout(
    data,
    RESIDENTIAL_CAR_ANCHORS.map(
      ([px, py, model, color], i): ParkedVehicleSite => ({
        id: `R${String(i + 1).padStart(2, "0")}`,
        model,
        color,
        // Keep the entire length inside the observed 5.2m perpendicular strip.
        center: [
          px / 5 - 250 + (i === 0 ? 0.3 : 0),
          i === 10
            ? 61.05
            : i === 4
              ? 60.42
              : Math.min(60.35, Math.max(60.05, py / 5 - 250)) +
                (i === 0 ? 0.05 : 0),
        ],
        yaw:
          i === 10
            ? 1.28
            : (i % 3 === 0 ? Math.PI : 0) + (i % 2 ? 0.012 : -0.009),
      }),
    ),
    0.002,
  );

/** Lawn between the existing public sidewalk and the concrete parking strip.
 * North edge uses the same retained OSM axis/sidewalk normal, avoiding a seam. */
export const residentialMedianSoil = (
  data: NeighborhoodData,
): GroundPoint[] => {
  const axis = easternStreetPlan(data).axis;
  const edge = (x: number): GroundPoint => {
    const i = axis.findIndex(
        (b, i) => i > 0 && axis[i - 1][0] <= x && b[0] >= x,
      ),
      a = axis[i - 1],
      b = axis[i],
      slope = (b[1] - a[1]) / (b[0] - a[0]);
    // Offset at constant X after applying the sidewalk's normal.
    return [x, a[1] + (x - a[0]) * slope + 6.15 * Math.hypot(1, slope)];
  };
  return [
    edge(62.2),
    ...axis.filter(([x]) => x > 62.2 && x < 169.2).map(([x]) => edge(x)),
    edge(169.2),
    [169.2, 57.6],
    [62.2, 57.6],
  ];
};

export const residentialForecourtLayout = (data: NeighborhoodData) => {
  const soil = residentialMedianSoil(data),
    plants: FoliagePlant[] = [];
  const root = (
    id: string,
    x: number,
    z: number,
    height: number,
    crownRadius: number,
    shrub = false,
  ) =>
    plants.push({
      id,
      position: [x, terrainSurfaceHeight(data, x, z), z],
      height,
      crownRadius,
      shrub,
    });
  // Trunk locations are interpreted inside the aerial canopy footprints.
  // Canopy spread is not treated as an accurately surveyed trunk position.
  [
    [77, 55.8, 8.5, 2.7],
    [96, 54.1, 10.2, 3.2],
    [114.5, 53.4, 9.3, 3.1],
    [137, 51.6, 11.1, 3.8],
    [163, 50.2, 10.3, 3.5],
  ].forEach(([x, z, h, r], i) => root(`residential-tree-${i}`, x, z, h, r));
  // Aperiodic shrubs confined to the known soft strip, with a crown margin.
  for (let x = 63; x < 168; x += 1.65) {
    const north = soil.slice(0, -2);
    const i = north.findIndex(
        (b, j) => j > 0 && north[j - 1][0] <= x && b[0] >= x,
      ),
      a = north[i - 1],
      b = north[i],
      edge = a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
    for (let z = edge + 0.65; z < 56.95; z += 1.55) {
      const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453,
        f = n - Math.floor(n),
        m = Math.sin(x * 61.734 + z * 17.127) * 31371.19,
        g = m - Math.floor(m),
        px = x + (f - 0.5) * 1.05,
        pz = z + (g - 0.5) * 0.85,
        radius = 0.48 + f * 0.12;
      if (
        !Array.from({ length: 24 }, (_, j) => (j * Math.PI) / 12).every((a) =>
          pointInGroundPolygon(
            px + Math.cos(a) * radius,
            pz + Math.sin(a) * radius,
            soil,
          ),
        )
      )
        continue;
      root(
        `residential-shrub-${plants.length}`,
        px,
        pz,
        0.65 + f * 0.75,
        radius,
        true,
      );
    }
  }
  const position = (x: number, z: number): [number, number, number] => [
    x,
    terrainSurfaceHeight(data, x, z) + 0.003,
    z,
  ];
  return {
    soil,
    plants,
    cars: residentialParkingLayout(data),
    lamps: [
      [99.2, 66.9],
      [164.5, 66.9],
    ].map(([x, z], i) => ({
      id: `residential-yard-${i}`,
      center: [x, z] as GroundPoint,
      position: position(x, z),
      height: 4.2,
      arm: 0.12,
      kind: "compact" as const,
      toward: [0, -1] as GroundPoint,
      yaw: Math.PI,
    })),
    // Locations/heights interpreted from July 2022 ground views, ~1m uncertainty.
    refuse: RESIDENTIAL_REFUSE_CENTERS.map(([x, z]) => position(x, z)),
    drain: position(97.1, 62.95),
    signs: [
      {
        id: "residential-zone-end",
        position: position(47, 66.9),
        kind: "no-parking-zone-end" as const,
        height: 2.55,
        width: 0.6,
        sizeY: 0.8,
        yaw: Math.PI / 2,
      },
      {
        id: "residential-exit-yield",
        position: position(46.7, 62.2),
        kind: "yield" as const,
        height: 2.45,
        width: 0.65,
        sizeY: 0.65,
        yaw: Math.PI / 2,
      },
    ],
  };
};
