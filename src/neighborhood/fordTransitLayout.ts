import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";

/** Ford 2007 Transit technical drawings, printed pp. 8-9: MWB low roof FWD.
 * User requested a lower red cab; the wheel/axle/parking registration is retained. */
export const TRANSIT_DIMENSIONS = {
  length: 5.23,
  width: 1.974,
  widthWithMirrors: 2.36,
  height: 2.047,
  wheelbase: 3.3,
  frontOverhang: 0.933,
  rearOverhang: 0.997,
  wheelRadius: 0.335,
};
/** Convert the former tall body's fittings to the selected lower roof envelope.
 * Wheels and tyre cutouts are constructed in physical coordinates separately. */
export const TRANSIT_BODY_SCALE = TRANSIT_DIMENSIONS.height / 2.363;
export const transitBodyPoint = (
  p: [number, number, number],
): [number, number, number] => [p[0], p[1] * TRANSIT_BODY_SCALE, p[2]];
export const TRANSIT_PARKING = {
  center: [-4.4, 17.5] as [number, number],
  yaw: -Math.PI / 2,
};
/** @internal Test/build inspection API; retained outside the render graph. */
export const transitPoint = (x: number, y: number, z: number) => {
  const c = Math.cos(TRANSIT_PARKING.yaw),
    s = Math.sin(TRANSIT_PARKING.yaw);
  return [
    TRANSIT_PARKING.center[0] + x * c + z * s,
    y,
    TRANSIT_PARKING.center[1] - x * s + z * c,
  ] as [number, number, number];
};
export const transitPlacement = (data: NeighborhoodData) => {
  const front =
      -TRANSIT_DIMENSIONS.length / 2 + TRANSIT_DIMENSIONS.frontOverhang,
    rear = front + TRANSIT_DIMENSIONS.wheelbase;
  const contacts = [-0.91, 0.91].flatMap((x) =>
    [front, rear].map((z) => transitPoint(x, 0, z)),
  );
  const heights = contacts.map(
    ([x, , z]) => terrainSurfaceHeight(data, x, z) + 0.003,
  );
  const forward = (heights[0] + heights[2]) / 2,
    back = (heights[1] + heights[3]) / 2;
  const left = (heights[0] + heights[1]) / 2,
    right = (heights[2] + heights[3]) / 2;
  return {
    frontAxle: front,
    rearAxle: rear,
    base: (forward + back) / 2,
    pitch: Math.atan2(forward - back, TRANSIT_DIMENSIONS.wheelbase),
    roll: Math.atan2(right - left, 1.82),
    contacts,
  };
};
