import { ExtrudeGeometry, Shape } from "three";
import {
  TRANSIT_DIMENSIONS as D,
  TRANSIT_BODY_SCALE,
  transitBodyPoint,
} from "./fordTransitLayout.ts";
import { removeGlazingBacking } from "./glazingGeometry.ts";

export type TransitPoint = [number, number, number];

// Clear the body's 6 cm rounded bevel, rather than burying glass in the red shell.
export const TRANSIT_WINDSHIELD: TransitPoint[] = (
  [
    [-0.83, 1.37, -1.69],
    [0.83, 1.37, -1.69],
    [0.77, 2.13, -0.985],
    [-0.77, 2.13, -0.985],
  ] as TransitPoint[]
).map(transitBodyPoint);
export const transitCabSide = (side: number): TransitPoint[] =>
  (
    [
      [side * 1.015, 1.35, -1.51],
      [side * 1.015, 1.35, -0.39],
      [side * 1.015, 2.12, -0.39],
      [side * 1.015, 2.12, -0.83],
    ] as TransitPoint[]
  ).map(transitBodyPoint);
export const transitRearWindow = (side: number, margin = 0): TransitPoint[] => {
  const x = side * 0.47,
    half = 0.365 + margin,
    low = 1.385 * TRANSIT_BODY_SCALE - margin,
    top = 2.035 * TRANSIT_BODY_SCALE + margin;
  return [
    [x - half, low, 2.576],
    [x + half, low, 2.576],
    [x + half, top, 2.576],
    [x - half, top, 2.576],
  ];
};

/** User-marked visible side; door and glazing dimensions are visual estimates. */
export const TRANSIT_PASSENGER_DOOR = {
  side: -1,
  frontZ: -0.28,
  rearZ: 1.47,
  bottom: 0.62,
  top: 2.19,
  window: { frontZ: -0.14, rearZ: 1.33, bottom: 1.37, top: 2.08 },
  rearWindow: { frontZ: 1.62, rearZ: 2.33, bottom: 1.37, top: 2.08 },
};
export const transitPassengerDoor = () => {
  const c = TRANSIT_PASSENGER_DOOR,
    w = c.window;
  const points = (x: number, yz: [number, number][]): TransitPoint[] =>
    yz.map(([y, z]) => transitBodyPoint([c.side * x, y, z]));
  const outline: [number, number][] = [
    [c.bottom + 0.06, c.frontZ],
    [c.bottom, c.frontZ + 0.06],
    [c.bottom, c.rearZ - 0.28],
    [c.bottom + 0.22, c.rearZ],
    [c.top - 0.06, c.rearZ],
    [c.top, c.rearZ - 0.06],
    [c.top, c.frontZ + 0.06],
    [c.top - 0.06, c.frontZ],
  ];
  const window = (w: typeof c.window, margin: number): [number, number][] => {
    const low = w.bottom - margin,
      high = w.top + margin,
      front = w.frontZ - margin,
      rear = w.rearZ + margin,
      r = 0.055;
    return [
      [low + r, front],
      [low, front + r],
      [low, rear - r],
      [low + r, rear],
      [high - r, rear],
      [high, rear - r],
      [high, front + r],
      [high - r, front],
    ];
  };
  const seam = points(1.018, outline);
  return {
    skin: points(1.004, outline),
    seam: [...seam, seam[0]],
    gasket: points(1.021, window(w, 0.025)),
    glass: points(1.027, window(w, 0)),
    rearGasket: points(1.021, window(c.rearWindow, 0.025)),
    rearGlass: points(1.027, window(c.rearWindow, 0)),
    track: {
      position: transitBodyPoint([c.side * 1.019, 1.23, 1.89]),
      size: [0.025, 0.035 * TRANSIT_BODY_SCALE, 1.04] as TransitPoint,
    },
    handle: {
      position: transitBodyPoint([c.side * 1.045, 1.2, -0.015]),
      size: [0.055, 0.052 * TRANSIT_BODY_SCALE, 0.21] as TransitPoint,
    },
  };
};

export const transitBodyGeometry = (frontAxle: number, rearAxle: number) => {
  const body = new Shape();
  body.moveTo(-2.5, 0.48);
  body.lineTo(-2.55, 0.78);
  body.quadraticCurveTo(-2.51, 1.06, -2.36, 1.16);
  body.lineTo(-1.6, 1.32);
  body.lineTo(-0.84, 2.18);
  body.quadraticCurveTo(-0.68, 2.363 - 0.06, -0.43, 2.363 - 0.06);
  body.lineTo(2.34, 2.363 - 0.06);
  body.quadraticCurveTo(2.49, 2.25, 2.5, 2.18);
  body.lineTo(2.5, 0.48);
  for (const z of [rearAxle, frontAxle]) {
    const radius = 0.405,
      a = Math.asin((0.48 * TRANSIT_BODY_SCALE - D.wheelRadius) / radius);
    body.lineTo(z + Math.cos(a) * radius, 0.48);
    body.absellipse(
      z,
      D.wheelRadius / TRANSIT_BODY_SCALE,
      radius,
      radius / TRANSIT_BODY_SCALE,
      a,
      Math.PI - a,
      false,
      0,
    );
  }
  body.lineTo(-2.5, 0.48);
  body.closePath();
  const geometry = new ExtrudeGeometry(body, {
    depth: D.width - 0.12,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 3,
    steps: 1,
    curveSegments: 18,
  });
  geometry.translate(0, 0, -(D.width - 0.12) / 2);
  geometry.rotateY(-Math.PI / 2);
  geometry.scale(1, TRANSIT_BODY_SCALE, 1);
  const door = transitPassengerDoor();
  const opened = removeGlazingBacking(geometry, [
    TRANSIT_WINDSHIELD,
    transitCabSide(-1),
    transitCabSide(1),
    door.glass,
    door.rearGlass,
    transitRearWindow(-1),
    transitRearWindow(1),
  ]);
  geometry.dispose();
  return opened;
};
