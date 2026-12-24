import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { FacadeBox } from "./sceneTypes.ts";

export const FAN_BENCH = {
  center: [-13.3, 4.3] as const,
  aerialPixel: [1183.5, 1271.5] as const,
  stumpHeight: 1.9,
  stumpRadius: 0.23,
  armStart: 0.15,
  seatWidth: 0.38,
  seatThickness: 0.14,
  arms: [
    { clock: "3:00", angle: 0, length: 2.15, height: 0.76 },
    { clock: "4:30", angle: Math.PI / 4, length: 1.9, height: 0.62 },
    { clock: "6:00", angle: Math.PI / 2, length: 1.45, height: 0.48 },
    { clock: "7:30", angle: (Math.PI * 3) / 4, length: 1.6, height: 0.34 },
  ],
  reservedBed: { center: [-11.6, 1.95] as const, size: 3 },
};
const fanBenchPoint = (angle: number, radius: number): [number, number] => [
  FAN_BENCH.center[0] + Math.cos(angle) * radius,
  FAN_BENCH.center[1] + Math.sin(angle) * radius,
];
export const reservedFanBedPolygon = (): [number, number][] => {
  const {
      center: [x, z],
      size,
    } = FAN_BENCH.reservedBed,
    h = size / 2;
  return [
    [x - h, z - h],
    [x + h, z - h],
    [x + h, z + h],
    [x - h, z + h],
  ];
};
export const fanBenchLayout = (data: NeighborhoodData) => {
  const c = FAN_BENCH,
    boxes: (FacadeBox & { rotationY?: number })[] = [];
  const base = Math.max(
    terrainSurfaceHeight(data, ...c.center),
    ...c.arms.flatMap((arm) =>
      [0.5, c.armStart + arm.length - 0.18].map((r) =>
        terrainSurfaceHeight(data, ...fanBenchPoint(arm.angle, r)),
      ),
    ),
  );
  const supports: {
    position: [number, number, number];
    height: number;
    radius: number;
  }[] = [];
  const arms = c.arms.map((arm) => {
    const r = c.armStart + arm.length / 2,
      [x, z] = fanBenchPoint(arm.angle, r),
      seatY = base + arm.height;
    for (const side of [-1, 1])
      boxes.push({
        position: [
          x - Math.sin(arm.angle) * side * 0.098,
          seatY - c.seatThickness / 2,
          z + Math.cos(arm.angle) * side * 0.098,
        ],
        scale: [arm.length, c.seatThickness, 0.185],
        color: side < 0 ? "#a78155" : "#967044",
        rotationY: -arm.angle,
      });
    for (const r of [0.5, c.armStart + arm.length - 0.18]) {
      const [px, pz] = fanBenchPoint(arm.angle, r),
        bottom = terrainSurfaceHeight(data, px, pz) - 0.055,
        top = seatY - c.seatThickness;
      supports.push({
        position: [px, (bottom + top) / 2, pz],
        height: top - bottom,
        radius: 0.075,
      });
    }
    return {
      ...arm,
      seatY,
      tip: fanBenchPoint(arm.angle, c.armStart + arm.length),
    };
  });
  const {
      center: [bx, bz],
      size,
    } = c.reservedBed,
    h = size / 2;
  // Low stone outline reserves the soil square; planting is intentionally deferred.
  for (const sign of [-1, 1]) {
    for (const axis of [0, 1]) {
      const x = axis === 0 ? bx + sign * h : bx,
        z = axis === 0 ? bz : bz + sign * h,
        y = terrainSurfaceHeight(data, x, z) + 0.04;
      boxes.push({
        position: [x, y, z],
        scale:
          axis === 0 ? [0.09, 0.08, size + 0.09] : [size - 0.09, 0.08, 0.09],
        color: "#898d7c",
      });
    }
  }
  return { base, boxes, supports, arms };
};
