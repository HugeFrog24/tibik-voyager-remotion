import { katharinenLayout } from "./katharinenLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { SCHOOL_NORTH, ENTRANCE_PAVING } from "./schoolNorthLayout.ts";
import type { FacadeBox, GroundPoint } from "./sceneTypes.ts";

/** DOP20/retained OSM alignment; widths and kerb details interpreted from July
 * 2022 Street View 77AQWYjegGo53H94QucQRw and 7QF5xx3dRvMcYF-VfND0tA.
 * This is the southern Zerbster/Oebisfelder junction, not a surveyed road design.
 */
export const katharinenStreetLayout = (data: NeighborhoodData) => {
  const k = katharinenLayout(data),
    w = k.world;
  const north = (x: number, z: number): GroundPoint => [
    SCHOOL_NORTH.origin[0] +
      Math.cos(SCHOOL_NORTH.yaw) * x +
      Math.sin(SCHOOL_NORTH.yaw) * z,
    SCHOOL_NORTH.origin[2] -
      Math.sin(SCHOOL_NORTH.yaw) * x +
      Math.cos(SCHOOL_NORTH.yaw) * z,
  ];
  const joinFront = north(-26, ENTRANCE_PAVING.sidewalkFront),
    joinBack = north(-26, ENTRANCE_PAVING.sidewalkBack),
    eastFront = north(3, ENTRANCE_PAVING.sidewalkFront);
  const island: GroundPoint[] = [
    w(15, 15.2),
    w(10.5, 15.8),
    w(7.5, 16.9),
    w(4, 19.5),
    [-17.2, -46.2],
    [-13.8, -44],
    [12, -44.5],
  ];
  const road: GroundPoint[] = [
    w(0, 7.8),
    w(61.72, 7.8),
    w(61.72, 15.2),
    ...island,
    eastFront,
    joinFront,
    [-22, -36.6],
    [-31.65, -36.7],
  ];
  const walks: GroundPoint[][] = [
    [
      [-56, -41],
      [-39.55, -41],
      w(0, 0),
      w(0, 7.8),
      [-31.65, -36.7],
      [-56, -38.5],
    ],
    [
      [-31.65, -36.7],
      [-22, -36.6],
      joinFront,
      joinBack,
      [-22, -34.8],
      [-31.65, -34.9],
    ],
  ];
  const parking: GroundPoint[] = [
    w(61.72, 15.2),
    w(20, 15.2),
    w(20, 18.1),
    w(61.72, 18.1),
  ];
  const kerbs: (FacadeBox & { rotationY: number })[] = [];
  for (const edge of [
    island,
    [[-22, -36.6], joinFront, eastFront] as GroundPoint[],
  ])
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1],
        b = edge[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz),
        n = Math.ceil(length / 0.75);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n,
          x = a[0] + t * dx,
          z = a[1] + t * dz;
        kerbs.push({
          position: [x, terrainSurfaceHeight(data, x, z) + 0.036, z],
          scale: [length / n - 0.006, 0.07, 0.15],
          rotationY: -Math.atan2(dz, dx),
          color: j % 4 ? "#a3a39a" : "#96998f",
        });
      }
    }
  return { road, parking, walks, kerbs };
};
