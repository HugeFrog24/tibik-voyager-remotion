import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { eastFacingOutdoorBench } from "./outdoorBenchLayout.ts";
import type { GroundPoint } from "./sceneTypes.ts";

/** User-marked pocket north of the Turnhalle; interpreted dimensions, not a survey. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const SPORTS_CORNER_GARDEN = {
  benches: [
    [51.6, -26.7],
    [51.6, -24.0],
  ] as const,
  benchLength: 1.8,
  soil: [
    [46.3, -30.1],
    [52.5, -30.1],
    [52.5, -28.3],
    [50.65, -28.3],
    [50.65, -23.65],
    [46.3, -23.65],
  ] as GroundPoint[],
};
export const sportsCornerGardenLayout = (data: NeighborhoodData) => {
  const bushes: {
    id: string;
    position: [number, number, number];
    height: number;
    crownRadius: number;
    shrub: true;
    color: string;
  }[] = [];
  const add = (x: number, z: number, low = false) => {
    const n = (Math.sin(x * 17.3 + z * 9.7) + 1) / 2;
    bushes.push({
      id: `sports-corner-shrub-${bushes.length}`,
      position: [x, terrainSurfaceHeight(data, x, z), z],
      height: low ? 0.55 + n * 0.15 : 1.15 + n * 0.5,
      crownRadius: low ? 0.53 : 0.72 + n * 0.11,
      shrub: true,
      color: ["#69804f", "#738759", "#5d7548", "#718351"][bushes.length % 4],
    });
  };
  for (const x of [47.2, 48.5, 49.8])
    for (const z of [-28.6, -27.3, -26, -24.7]) add(x, z);
  for (const x of [46.95, 48.2, 49.45, 50.7, 51.7]) add(x, -29.3);
  for (const z of [-27.9, -26.6, -25.3, -24.4]) add(50.1, z, true);
  return {
    soil: SPORTS_CORNER_GARDEN.soil,
    bushes,
    benches: SPORTS_CORNER_GARDEN.benches.map((p) =>
      eastFacingOutdoorBench(data, p, SPORTS_CORNER_GARDEN.benchLength),
    ),
  };
};
