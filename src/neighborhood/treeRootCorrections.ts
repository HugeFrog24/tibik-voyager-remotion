import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";
type Plant = {
  id: string;
  position: readonly [number, number, number];
  shrub?: boolean;
};
/** Render corrections only. Retain the original OSM/DOP20 registrations. */
const rootCorrections: Record<string, GroundPoint> = {
  "osm-7114172595": [-24.6, 3.1], // user-marked courtyard tree: northeast onto grass
  "osm-7114172528": [-60.95, 0.52], // western path edge
  "west-west-crown-7": [-36.8, -8], // diagonal path
  "west-west-crown-14": [-63.6, 25.2], // western access road
  "west-west-crown-18": [-49.2, 42.6], // shed roof edge
  "perimeter-perimeter-south-35": [102.626, 30.826],
  "perimeter-perimeter-south-36": [96.903, 35.212],
  "perimeter-perimeter-south-37": [91.179, 35.398],
  "perimeter-perimeter-south-38": [85.655, 35.385],
  "perimeter-perimeter-east-97": [108.12, 7.058],
  "perimeter-perimeter-east-98": [108.23, 12.628],
  "perimeter-perimeter-east-99": [108.34, 18.198], // track edges
  "north-01": [40.3, -37.3],
  "north-02": [65.5, -37.9],
  "north-03": [76.5, -38.1], // Oebisfelder curb verge
  "zerbster-canopy-Z01": [-0.9, -145.5],
  "zerbster-canopy-Z22": [-22.9, -128.5],
  "zerbster-canopy-Z35": [124.5, -117.1],
  "zerbster-canopy-Z36": [2.9, -114.9],
  "zerbster-canopy-Z62": [184.5, -90.1],
  "zerbster-canopy-Z78": [156.5, -60.5],
  "zerbster-canopy-Z85": [170.3, -53.5],
  "zerbster-canopy-Z88": [35.5, -50.7],
  "zerbster-canopy-V11": [134.1, -57.7],
  "zerbster-canopy-V45": [149.5, -61.3], // context walks/turning circle/lawn edges
};
export const plantedTreePose = <T extends Plant>(
  data: NeighborhoodData,
  plant: T,
): T => {
  const p = !plant.shrub && rootCorrections[plant.id];
  return p
    ? { ...plant, position: [p[0], terrainSurfaceHeight(data, ...p), p[1]] }
    : plant;
};
