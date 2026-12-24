import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { PlayBar, PlayPoint } from "./schoolPlaygroundLayout.ts";
import { RUNNING_TRACK } from "./runningTrackLayout.ts";

/** Two user-marked small-field goals. Sizes are estimates, not a normative spec. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const SPORTS_GOALS = {
  fieldCenter: [81, 19.6] as [number, number],
  separation: 26,
  angle: RUNNING_TRACK.angle,
  width: 5,
  height: 2,
  depth: 1.4,
  rearHeight: 1.6,
  postRadius: 0.04,
  netPitch: 0.14,
} as const;

/** @internal Test/build inspection API; retained outside the render graph. */
export const goalWorld = (
  end: number,
  u: number,
  v: number,
): [number, number] => {
  const c = SPORTS_GOALS,
    x = (end * c.separation) / 2 + u;
  return [
    c.fieldCenter[0] + x * Math.cos(c.angle) - v * Math.sin(c.angle),
    c.fieldCenter[1] + x * Math.sin(c.angle) + v * Math.cos(c.angle),
  ];
};

export const sportsGoalsLayout = (data: NeighborhoodData) =>
  [-1, 1].map((end) => {
    const c = SPORTS_GOALS,
      facing = -end,
      back = -facing * c.depth;
    const point = (u: number, v: number, y: number): PlayPoint => {
      const [x, z] = goalWorld(end, u, v);
      return [x, terrainSurfaceHeight(data, x, z) + y, z];
    };
    const frame: PlayBar[] = [],
      net: PlayBar[] = [];
    const bar = (a: PlayPoint, b: PlayPoint) =>
      frame.push({
        a,
        b,
        radius: c.postRadius,
        color: "#dedfd8",
        material: "metal",
      });
    const cord = (a: PlayPoint, b: PlayPoint) =>
      net.push({ a, b, radius: 0.003, color: "#a7ac9f", material: "rope" });
    for (const v of [-c.width / 2, c.width / 2]) {
      bar(point(0, v, 0), point(0, v, c.height));
      bar(point(back, v, 0.04), point(back, v, c.rearHeight));
      bar(point(0, v, c.height), point(back, v, c.rearHeight));
      bar(point(0, v, 0.04), point(back, v, 0.04));
    }
    bar(point(0, -c.width / 2, c.height), point(0, c.width / 2, c.height));
    bar(point(back, -c.width / 2, 0.04), point(back, c.width / 2, 0.04));
    bar(
      point(back, -c.width / 2, c.rearHeight),
      point(back, c.width / 2, c.rearHeight),
    );
    const across = Math.ceil(c.width / c.netPitch),
      deep = Math.ceil(c.depth / c.netPitch),
      high = Math.ceil(c.rearHeight / c.netPitch);
    for (let i = 0; i <= across; i++) {
      const v = -c.width / 2 + (c.width * i) / across;
      cord(point(back, v, 0.04), point(back, v, c.rearHeight));
      cord(point(0, v, c.height), point(back, v, c.rearHeight));
    }
    for (let i = 0; i <= high; i++) {
      const y = 0.04 + ((c.rearHeight - 0.04) * i) / high;
      cord(point(back, -c.width / 2, y), point(back, c.width / 2, y));
      for (const v of [-c.width / 2, c.width / 2])
        cord(point(0, v, y), point(back, v, y));
    }
    for (let i = 0; i <= deep; i++) {
      const u = (back * i) / deep,
        top = c.height + ((c.rearHeight - c.height) * i) / deep;
      cord(point(u, -c.width / 2, top), point(u, c.width / 2, top));
      for (const v of [-c.width / 2, c.width / 2])
        cord(point(u, v, 0.04), point(u, v, top));
    }
    return { end, facing, center: goalWorld(end, 0, 0), frame, net };
  });

export const blocksSportsGoal = (x: number, z: number, radius = 0) => {
  const c = SPORTS_GOALS,
    dx = x - c.fieldCenter[0],
    dz = z - c.fieldCenter[1];
  const u = dx * Math.cos(c.angle) + dz * Math.sin(c.angle),
    v = -dx * Math.sin(c.angle) + dz * Math.cos(c.angle);
  return [-1, 1].some((end) => {
    const a = (end * c.separation) / 2,
      b = a + end * c.depth;
    return (
      Math.hypot(
        Math.max(Math.min(a, b) - u, 0, u - Math.max(a, b)),
        Math.max(Math.abs(v) - c.width / 2, 0),
      ) <=
      radius + 0.1
    );
  });
};
