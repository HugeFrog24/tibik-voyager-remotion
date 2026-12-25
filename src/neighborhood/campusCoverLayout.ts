import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";

/** Additional round lids visible in the navigated satellite view. DOP20 has
 * only 2–4 source pixels across a lid; positions ±0.6m and sizes are estimates.
 * The existing north-entry, west-yard and gravel-court covers are retained. */
const CAMPUS_COVER_REGISTRATIONS = [
  {
    id: "north-east-approach",
    center: [23.8, -39.25] as const,
    radius: 0.31,
    collarRadius: 0.43,
    pavingHeight: 0.035,
  },
  {
    id: "southwest-track-west",
    center: [57.8, 29.3] as const,
    radius: 0.29,
    collarRadius: 0.4,
    pavingHeight: 0,
  },
  {
    id: "southwest-track-east",
    center: [59.2, 28.3] as const,
    radius: 0.29,
    collarRadius: 0.4,
    pavingHeight: 0,
  },
];
export const campusCoverLayout = (data: NeighborhoodData) =>
  CAMPUS_COVER_REGISTRATIONS.map((p) => {
    const [x, z] = p.center,
      e = 0.1;
    return {
      ...p,
      position: [
        x,
        terrainSurfaceHeight(data, x, z) + p.pavingHeight + 0.006,
        z,
      ] as [number, number, number],
      normal: [
        -(
          terrainSurfaceHeight(data, x + e, z) -
          terrainSurfaceHeight(data, x - e, z)
        ) /
          (2 * e),
        1,
        -(
          terrainSurfaceHeight(data, x, z + e) -
          terrainSurfaceHeight(data, x, z - e)
        ) /
          (2 * e),
      ] as [number, number, number],
    };
  });
