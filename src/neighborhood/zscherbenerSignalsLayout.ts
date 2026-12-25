import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";

/** July 2022 Street View: opposing curb masts, each with back-to-back road
 * heads, a lower pedestrian unit, yellow request box and white top fixture.
 * Offsets/heights are photo interpretations registered to the retained street.
 * The top fixture's function and local signal timings were not established. */
export const crossingSignalsLayout = (data: NeighborhoodData) => {
  const axis = data.paths.find((p) => p.id === 159845921)!.points;
  const atCurb = (x: number, across: number): GroundPoint => {
    const index = axis.findIndex(
      (b, i) => i > 0 && axis[i - 1][0] <= x && b[0] >= x,
    );
    const a = axis[index - 1],
      b = axis[index];
    const slope = (b[2] - a[2]) / (b[0] - a[0]);
    return [
      x - (across * slope) / Math.hypot(1, slope),
      a[2] + (x - a[0]) * slope + across / Math.hypot(1, slope),
    ];
  };
  const north = atCurb(-180.8, -4.45),
    south = atCurb(-186.3, 4.45);
  return (
    [
      { id: "north", center: north, opposite: south },
      { id: "south", center: south, opposite: north },
    ] as const
  ).map((mast) => {
    const acrossYaw = Math.atan2(
      mast.opposite[0] - mast.center[0],
      mast.opposite[1] - mast.center[1],
    );
    const a = atCurb(mast.center[0] - 1, 0),
      b = atCurb(mast.center[0] + 1, 0);
    const roadYaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return {
      ...mast,
      position: [
        mast.center[0],
        terrainSurfaceHeight(data, ...mast.center),
        mast.center[1],
      ] as [number, number, number],
      roadYaws: [roadYaw, roadYaw + Math.PI],
      pedestrianYaw: acrossYaw,
      buttonYaw: acrossYaw + Math.PI,
    };
  });
};

export const SIGNAL_HEAD_PROFILE = {
  road: {
    width: 0.31,
    height: 1.02,
    radius: 0.103,
    pitch: 0.3,
    lenses: 3,
    centerHeight: 3.18,
  },
  pedestrian: {
    width: 0.27,
    height: 0.58,
    radius: 0.084,
    pitch: 0.24,
    lenses: 2,
    centerHeight: 2.27,
  },
} as const;
