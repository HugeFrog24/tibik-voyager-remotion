import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";

export const ZEBRA_CROSSING = {
  center: [-22.099, 53.932] as GroundPoint,
  aerialPixel: [1139.505, 1519.66] as GroundPoint,
  roadTangent: [0.9994721, -0.0324897] as GroundPoint,
  stripes: 7,
  stripeWidth: 0.5,
  stripeGap: 0.5,
  stripeLength: 3,
  carriagewayWidth: 7.5,
  signSide: 0.75,
  roadsideSignBottom: 2.1,
  overheadClearance: 5.0,
  signReference: "textures/zebra-crossing-sign.png",
};
/** U follows eastbound traffic, V crosses from the school toward AWO. */
export const zebraPoint = (u: number, v: number): GroundPoint => {
  const c = ZEBRA_CROSSING,
    [tx, tz] = c.roadTangent;
  return [c.center[0] + u * tx - v * tz, c.center[1] + u * tz + v * tx];
};
export const zebraCrossingLayout = (data: NeighborhoodData) => {
  const c = ZEBRA_CROSSING;
  const ground = (u: number, v: number) =>
    terrainSurfaceHeight(data, ...zebraPoint(u, v));
  const stripes = Array.from({ length: c.stripes }, (_, i) => {
    const v = (i - (c.stripes - 1) / 2) * (c.stripeWidth + c.stripeGap),
      h = c.stripeWidth / 2,
      d = c.stripeLength / 2;
    return [
      zebraPoint(-d, v - h),
      zebraPoint(d, v - h),
      zebraPoint(d, v + h),
      zebraPoint(-d, v + h),
    ];
  });
  const roadMax = Math.max(
    ...[-1.5, 0, 1.5].flatMap((u) => [-3.75, 0, 3.75].map((v) => ground(u, v))),
  );
  const u = -1.6,
    northV = -4.8,
    southV = 5.0;
  const signs = [
    {
      u,
      v: northV,
      centerY: ground(u, northV) + c.roadsideSignBottom + c.signSide / 2,
      overhead: false,
      mirror: true,
    },
    {
      u,
      v: southV,
      centerY: ground(u, southV) + c.roadsideSignBottom + c.signSide / 2,
      overhead: false,
      mirror: false,
    },
    {
      u,
      v: -0.7,
      centerY: roadMax + c.overheadClearance + c.signSide / 2,
      overhead: true,
      mirror: false,
    },
  ];
  const armTop = roadMax + c.overheadClearance + c.signSide + 0.22;
  const mast: [number, number, number][] = [
    [u, ground(u, northV), northV],
    [u, armTop - 2.8, northV],
    [u, armTop - 1.6, northV + 0.15],
    [u, armTop - 0.45, northV + 1.05],
    [u, armTop, northV + 2.35],
    [u, armTop, -0.7],
  ];
  return {
    stripes,
    signs,
    mast,
    roadMax,
    armTop,
    ground,
    yaw: Math.atan2(-c.roadTangent[0], -c.roadTangent[1]),
  };
};
