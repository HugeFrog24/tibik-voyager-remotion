import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import {
  NORTH_LAWN_REGIONS,
  NORTH_SHRUB_BEDS,
  NORTH_CANOPY_REGISTRATIONS,
} from "./northLandscapeRegistration.ts";
import { northLandscapeExclusions } from "./northLandscapeExclusions.ts";
import { groundPolygonRemainder } from "./groundPolygonDifference.ts";
import { pointInGroundPolygon } from "./schoolWestGroundsLayout.ts";
import { groundNoise } from "./groundSurfaceGeometry.ts";
import { approvedTreeAdditionsLayout } from "./approvedTreeAdditionsLayout.ts";
import { westLandscapeLayout } from "./westLandscapeLayout.ts";
import { perimeterPlantingLayout } from "./perimeterPlantingLayout.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import { northParkingGroundLayout } from "./northParkingLayout.ts";
import { SCHOOL_NORTH, ENTRANCE_PAVING, NORTH_BIKE_PARKING } from "./schoolNorthLayout.ts";
import { NORTH_BACKGROUND_REGION, northBackgroundLayout } from "./northBackgroundLayout.ts";

/** Close the user-identified bare verge against the modeled sidewalk. Retain the
 * aerial estimates for tree/shrub registration; only the turf edge is refined. */
const lawnBoundary = (region: (typeof NORTH_LAWN_REGIONS)[number]) => {
  if (!["campus-north-west", "campus-north-east"].includes(region.id))
    return region.polygon;
  const c = Math.cos(SCHOOL_NORTH.yaw),
    s = Math.sin(SCHOOL_NORTH.yaw),
    z = ENTRANCE_PAVING.sidewalkBack;
  const edgeAtWorldX = (x: number): GroundPoint => {
    const localX = (x - SCHOOL_NORTH.origin[0] - s * z) / c;
    return [x, SCHOOL_NORTH.origin[2] - s * localX + c * z];
  };
  if (region.id === "campus-north-west")
    return [
      edgeAtWorldX(region.polygon[0][0]),
      edgeAtWorldX(region.polygon[1][0]),
      ...region.polygon.slice(2),
    ];
  // The eastern lawn continues beyond the modeled sidewalk's +30m end. Keep
  // its farther aerial corner and transition there, rather than moving the street.
  const endX = SCHOOL_NORTH.origin[0] + c * 30 + s * z;
  return [
    edgeAtWorldX(region.polygon[0][0]),
    edgeAtWorldX(endX),
    ...region.polygon.slice(1),
  ];
};

const edgeDistance = (x: number, z: number, polygon: GroundPoint[]) =>
  Math.min(
    ...polygon.map((a, i) => {
      const b = polygon[(i + 1) % polygon.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = dx * dx + dz * dz;
      const t = length
        ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / length))
        : 0;
      return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    }),
  );

/** Additional vegetation, registered to the retained image/DGM. No original roots move. */
export const northLandscapeLayout = (data: NeighborhoodData) => {
  const obstacles = northLandscapeExclusions(data);
  const parking = northParkingGroundLayout().map((p) => p.polygon);
  const clear = (x: number, z: number, radius: number) =>
    !obstacles.some(
      (p) => pointInGroundPolygon(x, z, p) || edgeDistance(x, z, p) < radius,
    );
  const onLawn = (x: number, z: number) =>
    NORTH_LAWN_REGIONS.some((p) => pointInGroundPolygon(x, z, p.polygon));
  const root = (x: number, z: number): [number, number, number] => [
    x,
    terrainSurfaceHeight(data, x, z),
    z,
  ];
  const existing = [
    ...data.trees,
    ...westLandscapeLayout(data).trees,
    ...perimeterPlantingLayout(data).trees,
    ...approvedTreeAdditionsLayout(data),
  ];
  const trees = NORTH_CANOPY_REGISTRATIONS.filter(
    (p) =>
      onLawn(...p.center) &&
      clear(...p.center, 0.55) &&
      !existing.some(
        (t) =>
          Math.hypot(t.position[0] - p.center[0], t.position[2] - p.center[1]) <
          3,
      ),
  ).map((p) => ({
    id: "zerbster-canopy-" + p.id,
    position: root(...p.center),
    height: p.height,
    crownRadius: p.radius,
    color: ["#52743b", "#638248", "#426837", "#74904e"][
      Math.floor(groundNoise(...p.center) * 4)
    ],
    windScale: 1,
    registration: p,
  }));
  const shrubs: {
    id: string;
    position: [number, number, number];
    height: number;
    crownRadius: number;
    shrub: true;
    color: string;
    windScale: number;
  }[] = [];
  for (const bed of NORTH_SHRUB_BEDS) {
    const minX = Math.min(...bed.polygon.map((p) => p[0])),
      maxX = Math.max(...bed.polygon.map((p) => p[0]));
    const minZ = Math.min(...bed.polygon.map((p) => p[1])),
      maxZ = Math.max(...bed.polygon.map((p) => p[1]));
    for (let row = 0, z = minZ + 1; z < maxZ; z += 1.4, row++)
      for (
        let col = 0, x = minX + 1 + (row % 2) * 0.8;
        x < maxX;
        x += 1.65, col++
      ) {
        const px = x + (groundNoise(x, z) - 0.5) * 0.8,
          pz = z + (groundNoise(z, x) - 0.5) * 0.8,
          n = groundNoise(px, pz),
          r = 0.75 + n * 0.4;
        if (
          !pointInGroundPolygon(px, pz, bed.polygon) ||
          edgeDistance(px, pz, bed.polygon) < r + 0.15 ||
          !onLawn(px, pz) ||
          parking.some(
            (p) =>
              pointInGroundPolygon(px, pz, p) ||
              edgeDistance(px, pz, p) < r + 0.2,
          ) ||
          !clear(px, pz, r + 0.2)
        )
          continue;
        // Do not conceal a mapped trunk with a second shrub stem at its root.
        if (
          [...trees, ...existing].some(
            (t) => Math.hypot(t.position[0] - px, t.position[2] - pz) < 0.65,
          )
        )
          continue;
        shrubs.push({
          id: `zerbster-${bed.id}-shrub-${row}-${col}`,
          position: root(px, pz),
          height: 0.65 + n * 1.35,
          crownRadius: r,
          shrub: true,
          color: ["#426437", "#59743d", "#6d8145"][Math.floor(n * 3)],
          windScale: 1,
        });
      }
  }
  const lawns = NORTH_LAWN_REGIONS.flatMap((region) =>
    groundPolygonRemainder(
      [lawnBoundary(region)],
      [...obstacles, ...parking, NORTH_BACKGROUND_REGION],
    ).map((polygon) => ({
      id: region.id,
      scope: region.scope,
      polygon,
    })),
  );
  // Close the satellite-backed rectangle between the eastern bike pad's back
  // edge, the portal side and the north wall. Reuse this layer's existing turf;
  // subtract its current coverage as well as paving to avoid coplanar overlap.
  const inner = SCHOOL_NORTH.portalWidth / 2,
    outer = NORTH_BIKE_PARKING.centersX[1] + NORTH_BIKE_PARKING.padHalfWidth,
    c = Math.cos(SCHOOL_NORTH.yaw),
    s = Math.sin(SCHOOL_NORTH.yaw);
  const verge: GroundPoint[] = [
    [inner, NORTH_BIKE_PARKING.padBackZ],
    [outer, NORTH_BIKE_PARKING.padBackZ],
    [outer, SCHOOL_NORTH.wallZ],
    [inner, SCHOOL_NORTH.wallZ],
  ].map(([x, z]) => [
    SCHOOL_NORTH.origin[0] + c * x + s * z,
    SCHOOL_NORTH.origin[2] - s * x + c * z,
  ]);
  lawns.push(...groundPolygonRemainder(
    [verge], [...obstacles, ...parking, ...lawns.map((p) => p.polygon)],
  ).map((polygon) => ({
    id: "north-entrance-bike-verge-infill", scope: "campus", polygon,
  })));
  lawns.push(...northBackgroundLayout(data).lawns.map((polygon) => ({
    id: "northern-background-lawn", scope: "context", polygon,
  })));
  return { trees, shrubs, lawns };
};
