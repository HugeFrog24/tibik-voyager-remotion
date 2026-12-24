import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { eastFacingOutdoorBench } from "./outdoorBenchLayout.ts";
import { LITTER_BIN_DIMENSIONS } from "./litterBinLayout.ts";

/** DOP20 + user-marked positions. Dimensions/details are interpreted, not surveyed. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const SPORTS_SIDE_FIXTURES = {
  bench: {
    center: [49.25, 7.2] as const,
    length: 1.8,
    depth: 0.48,
    facing: "east" as const,
  },
  bin: { center: [49.25, 8.65] as const, ...LITTER_BIN_DIMENSIONS },
  cover: { center: [82.0, 5.4] as const, radius: 0.34, collarRadius: 0.51 },
};

export const sportsSideFixturesLayout = (data: NeighborhoodData) => {
  const { bench, bin, cover } = SPORTS_SIDE_FIXTURES;
  const benchModel = eastFacingOutdoorBench(data, bench.center, bench.length);
  const bx = bin.center[0],
    bz = bin.center[1],
    by = terrainSurfaceHeight(data, bx, bz);
  const cx = cover.center[0],
    cz = cover.center[1],
    cy = terrainSurfaceHeight(data, cx, cz);
  const epsilon = 0.1;
  return {
    bench: benchModel,
    bin: { ...bin, position: [bx, by, bz] as [number, number, number] },
    cover: {
      ...cover,
      position: [cx, cy + 0.006, cz] as [number, number, number],
      normal: [
        -(
          terrainSurfaceHeight(data, cx + epsilon, cz) -
          terrainSurfaceHeight(data, cx - epsilon, cz)
        ) /
          (2 * epsilon),
        1,
        -(
          terrainSurfaceHeight(data, cx, cz + epsilon) -
          terrainSurfaceHeight(data, cx, cz - epsilon)
        ) /
          (2 * epsilon),
      ] as [number, number, number],
    },
  };
};
