import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";

/** July 2022 Street View, checked against retained DOP/OSM. Heights, offsets and
 * paint rhythm are visual estimates, not a measured road or lighting survey. */
const mainAxis: GroundPoint[] = [
  [-198.158, 48.43],
  [-183.452, 49.415],
  [-122.56, 53.258],
  [-66.045, 54.258],
  [-45.486, 54.307],
  [-22.099, 53.932],
];
const zscherbenerStreetPoint = (x: number, across = 0): GroundPoint => {
  const i = Math.max(0, mainAxis.findIndex((p) => p[0] >= x) - 1);
  const a = mainAxis[Math.min(i, mainAxis.length - 2)],
    b = mainAxis[Math.min(i + 1, mainAxis.length - 1)];
  const slope = (b[1] - a[1]) / (b[0] - a[0]);
  const z = a[1] + (x - a[0]) * slope,
    length = Math.hypot(1, slope);
  return [x - (across * slope) / length, z + across / length];
};
type Lamp = {
  id: string;
  center: GroundPoint;
  toward: GroundPoint;
  height: number;
  arm: number;
  kind: "street" | "compact" | "old-green";
};
const ZSCHERBENER_STREET_LAMPS: Lamp[] = [
  // Return survey: the Am Gastronom lamp is on the northeast curb return,
  // not in the newly completed junction mouth at the earlier x -64.7 estimate.
  ...[-179, -139, -104, -57.4].map(
    (x, i): Lamp => ({
      id: `main-${i + 1}`,
      center: zscherbenerStreetPoint(x, -5.05),
      toward: [0, 1],
      height: 8.7,
      arm: 1.85,
      kind: "street",
    }),
  ),
  {
    id: "west-access",
    center: [-197.8, 93.2],
    toward: [1, 0],
    height: 7.6,
    arm: 1.55,
    kind: "street",
  },
  {
    id: "east-north",
    center: [-50.7, 66.2],
    toward: [1, 0],
    height: 8.5,
    arm: 1.75,
    kind: "street",
  },
  {
    id: "east-south",
    center: [-50.1, 96.2],
    toward: [1, 0],
    height: 8.2,
    arm: 1.65,
    kind: "street",
  },
  {
    id: "rear-white",
    center: [-166.9, 98.4],
    toward: [0, -1],
    height: 4.7,
    arm: 0.25,
    kind: "compact",
  },
  {
    id: "rear-green",
    center: [-130.1, 100.9],
    toward: [0, -1],
    height: 4.9,
    arm: 0.3,
    kind: "old-green",
  },
];
export const streetLampsLayout = (data: NeighborhoodData) =>
  ZSCHERBENER_STREET_LAMPS.map((l) => ({
    ...l,
    position: [
      l.center[0],
      terrainSurfaceHeight(data, ...l.center),
      l.center[1],
    ] as [number, number, number],
    yaw: Math.atan2(l.toward[0], l.toward[1]),
  }));

type Paint = {
  id: string;
  kind: "center" | "stop" | "crossing-guide" | "mouth" | "parking";
  polygon: GroundPoint[];
};
const roadRect = (
  x: number,
  v: number,
  length: number,
  width: number,
): GroundPoint[] => [
  zscherbenerStreetPoint(x - length / 2, v - width / 2),
  zscherbenerStreetPoint(x + length / 2, v - width / 2),
  zscherbenerStreetPoint(x + length / 2, v + width / 2),
  zscherbenerStreetPoint(x - length / 2, v + width / 2),
];
/** The rear/side roads remain unmarked. Retain the separately modeled zebra
 * east of this segment: paint stops before its existing seven stripes. */
export const zscherbenerStreetPaint = (): Paint[] => {
  const paint: Paint[] = [];
  for (let x = -195.5, i = 0; x < -27; x += 9, i++) {
    if (x > -189 && x < -175) continue;
    paint.push({
      id: `center-${i}`,
      kind: "center",
      polygon: roadRect(x, 0, 3, 0.13),
    });
  }
  // Two opposing stop lines and a dashed pedestrian furt, rather than a zebra.
  paint.push({
    id: "stop-westbound",
    kind: "stop",
    polygon: roadRect(-177.3, -1.85, 0.45, 3.55),
  });
  paint.push({
    id: "stop-eastbound",
    kind: "stop",
    polygon: roadRect(-187.2, 1.85, 0.45, 3.55),
  });
  for (const x of [-184.2, -181.2])
    for (let v = -3.5, i = 0; v < 3.6; v += 1, i++)
      paint.push({
        id: `furt-${x}-${i}`,
        kind: "crossing-guide",
        polygon: roadRect(x, v, 0.13, 0.5),
      });
  for (const [a, b] of [
    [-201.2, -195.4],
    [-50.4, -41.8],
  ])
    for (let x = a, i = 0; x < b; x += 2, i++)
      paint.push({
        id: `mouth-${a}-${i}`,
        kind: "mouth",
        polygon: roadRect(x, 3.62, 1, 0.25),
      });
  // Faded white parking ticks observed beside the rear service lane.
  for (let i = 0; i <= 5; i++) {
    const x = -179 + i * 2.6;
    for (let j = 0; j < 5; j++) {
      const z = 99.7 + j * 0.92;
      paint.push({
        id: `parking-${i}-${j}`,
        kind: "parking",
        polygon: [
          [x - 0.055, z],
          [x + 0.055, z],
          [x + 0.055, z + 0.43],
          [x - 0.055, z + 0.43],
        ],
      });
    }
  }
  return paint;
};
