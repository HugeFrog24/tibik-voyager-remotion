import { Euler, Vector3 } from "three";
import { STUDIO_CAMERA_LENS_VIEW } from "./studioCameraLayout.ts";
import type { Point3 } from "./rigMath";

export const PASS_DURATION = 6;
export const PASS_COUNT = 10;
export const FLIGHT_DURATION = PASS_DURATION * PASS_COUNT;
export const POV_PASS = PASS_COUNT - 1;
export const WIDE_PASS = POV_PASS - 1;
/** A 1.8-second face insert replaces part of the opening approach, keeping the film at 60 seconds. */
export const IDENTITY_CLOSE_START = 3;
export const IDENTITY_CLOSE_END = 4.8;
export const isIdentityCloseup = (seconds: number) =>
  seconds >= IDENTITY_CLOSE_START && seconds < IDENTITY_CLOSE_END;
/** A later three-quarter face study takes time from the first stellar flyby. */
export const SECOND_MACRO_START = 32;
export const SECOND_MACRO_END = 33.8;
export const isSecondMacro = (seconds: number) =>
  seconds >= SECOND_MACRO_START && seconds < SECOND_MACRO_END;
export const isFaceCloseup = (seconds: number) =>
  isIdentityCloseup(seconds) || isSecondMacro(seconds);
const SIDE_TRACK_OFFSET: Point3 = [-59.4, 2.0, -8.55];

export type PlanetSpec = {
  kind:
    | "ringed-warm"
    | "blue-gas"
    | "rocky"
    | "distant-gas"
    | "occluder"
    | "ochre-occluder";
  center: Point3;
  radius: number;
  orientation?: Point3;
  ring?: { innerRadius: number; outerRadius: number; rotation: Point3 };
};

export type StarSpec = {
  kind: "ember-star" | "blue-white-star" | "gold-star";
  center: Point3;
  radius: number;
  haloSize: number;
  color: string;
  brightness: number;
};

export const PLANETS_BY_PASS: readonly (readonly PlanetSpec[])[] = [
  [
    {
      kind: "ringed-warm",
      center: [-34, 15, -65],
      radius: 17,
      orientation: [0.55, 0.18, 0.55],
      ring: {
        innerRadius: 17.4,
        outerRadius: 29,
        rotation: [Math.PI / 2, 0, 0],
      },
    },
  ],
  [
    {
      kind: "blue-gas",
      center: [22, 10, -68],
      radius: 18,
      orientation: [-0.22, 0.27, -0.65],
    },
  ],
  [
    {
      kind: "rocky",
      center: [-28, 10, -68],
      radius: 14,
      orientation: [0.7, 0.35, -0.35],
    },
    {
      kind: "distant-gas",
      center: [48, 15, -65],
      radius: 18,
      orientation: [0.33, -0.1, 0.44],
    },
  ],
  [
    {
      kind: "occluder",
      center: [-32.1, 1.6, -3.93],
      radius: 8,
      orientation: [-0.82, 0.2, 0.65],
    },
  ],
  [
    {
      kind: "ochre-occluder",
      center: [42.4, 2.8, 4],
      radius: 8,
      orientation: [0.78, -0.22, -0.62],
    },
  ],
  [],
  [],
  [],
  [],
  [
    {
      kind: "blue-gas",
      center: [48, 3, 92],
      radius: 18,
      orientation: [0.1, 0.2, -0.55],
    },
  ],
];

/** Distant point-like stars with halos sized separately from their solid centers. */
export const STARS_BY_PASS: readonly (readonly StarSpec[])[] = [
  [],
  [],
  [],
  [],
  [],
  [
    {
      kind: "ember-star",
      center: [10, 38, -130],
      radius: 0.36,
      haloSize: 74,
      color: "#ff9870",
      brightness: 0.85,
    },
  ],
  [
    {
      kind: "blue-white-star",
      center: [-30, -24, -136],
      radius: 0.4,
      haloSize: 78,
      color: "#a6c8ff",
      brightness: 1.35,
    },
  ],
  [
    {
      kind: "gold-star",
      center: [56, 4, 130],
      radius: 0.42,
      haloSize: 84,
      color: "#ffe2a5",
      brightness: 1.15,
    },
  ],
  [],
  [
    {
      kind: "blue-white-star",
      center: [-56, 26, 210],
      radius: 0.35,
      haloSize: 74,
      color: "#b3d4ff",
      brightness: 1.0,
    },
  ],
];

export const passIndexAt = (seconds: number) =>
  Math.min(PASS_COUNT - 1, Math.max(0, Math.floor(seconds / PASS_DURATION)));

export const flightPosition = (passSeconds: number): Point3 => [
  -1.0 + 1.5 * passSeconds,
  -0.6 + 0.34 * passSeconds + 0.08 * Math.sin(passSeconds * 1.2),
  -30 + 10.4 * passSeconds,
];

/** Tangent of the craft's route, shared by the forward and backward course beams. */
export const flightDirection = (passSeconds: number): Point3 => [
  1.5,
  0.34 + 0.096 * Math.cos(passSeconds * 1.2),
  10.4,
];

export const flightAttitude = (seconds: number): Point3 => [
  -0.36 + 0.025 * Math.sin(seconds * 0.8),
  0.075 * Math.sin(seconds * 0.45),
  0.06 * Math.sin(seconds * 0.6),
];

/** Track with the moving frog so nearby stars and planets drift behind his face. */
const identityCloseCameraPosition = (seconds: number): Point3 => {
  const progress =
    (seconds - IDENTITY_CLOSE_START) /
    (IDENTITY_CLOSE_END - IDENTITY_CLOSE_START);
  const flight = flightPosition(seconds % PASS_DURATION);
  return [
    flight[0] + 0.25 + 0.3 * progress,
    flight[1] + 2.85 + 0.1 * progress,
    flight[2] + 4.45 - 0.25 * progress,
  ];
};

const identityCloseCameraTarget = (seconds: number): Point3 => {
  const flight = flightPosition(seconds % PASS_DURATION);
  return [flight[0], flight[1] + 2.0, flight[2] + 0.22];
};

/** Left three-quarter view; the moving camera reveals a different side of the turning head. */
const secondMacroCameraPosition = (seconds: number): Point3 => {
  const progress =
    (seconds - SECOND_MACRO_START) / (SECOND_MACRO_END - SECOND_MACRO_START);
  const flight = flightPosition(seconds % PASS_DURATION);
  return [
    flight[0] - 4.8 + 0.25 * progress,
    flight[1] + 4.4 + 0.16 * progress,
    flight[2] + 4.7 - 0.24 * progress,
  ];
};

const secondMacroCameraTarget = (seconds: number): Point3 => {
  const flight = flightPosition(seconds % PASS_DURATION);
  return [flight[0] - 0.7, flight[1] + 2.3, flight[2] + 0.2];
};

/** Physical camera origin at the rig lens; its sensor stabilizes toward the flight path. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const onboardCameraPosition = (seconds: number): Point3 => {
  const local = new Vector3(...STUDIO_CAMERA_LENS_VIEW).applyEuler(
    new Euler(...flightAttitude(seconds)),
  );
  local.add(new Vector3(...flightPosition(seconds % PASS_DURATION)));
  return [local.x, local.y, local.z];
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const onboardCameraTarget = (seconds: number): Point3 => {
  const position = onboardCameraPosition(seconds);
  const passSeconds = seconds % PASS_DURATION;
  const direction = new Vector3(...flightDirection(passSeconds)).normalize();
  direction.x += 0.12 + (0.08 * passSeconds) / PASS_DURATION;
  direction.y += 0.012 * Math.cos(seconds * 0.65);
  direction.normalize().multiplyScalar(80);
  return [
    position[0] + direction.x,
    position[1] + direction.y,
    position[2] + direction.z,
  ];
};

/** Slow side-track pan: the screen motion reads left to right from -X. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const sideTrackCameraPosition = (
  flight: Point3,
  passSeconds: number,
): Point3 => {
  const pan = passSeconds / PASS_DURATION - 0.5;
  const orbitZ = SIDE_TRACK_OFFSET[2] + 65 * pan;
  const orbitX = -Math.sqrt(60 * 60 - orbitZ * orbitZ);
  return [
    flight[0] + orbitX + 0.7 * pan,
    flight[1] + SIDE_TRACK_OFFSET[1] + 0.45 * pan,
    flight[2] + orbitZ,
  ];
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const sideTrackLookTarget = (
  flight: Point3,
  passSeconds: number,
): Point3 => {
  const pan = passSeconds / PASS_DURATION - 0.5;
  return [flight[0], flight[1] + 0.62, flight[2] - 1.8 * pan];
};

/** Opposite-side follow, rotating from a near-front view toward the +X side. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const oppositeSideCameraPosition = (
  flight: Point3,
  passSeconds: number,
): Point3 => {
  const progress = passSeconds / PASS_DURATION;
  const angle = 0.1 + 2.8 * progress;
  return [
    flight[0] + 60 * Math.sin(angle),
    flight[1] + 2.2 + 6 * (1 - progress) ** 2 + 0.45 * (progress - 0.5),
    flight[2] + 60 * Math.cos(angle),
  ];
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const oppositeSideLookTarget = (
  flight: Point3,
  passSeconds: number,
): Point3 => {
  const pan = passSeconds / PASS_DURATION - 0.5;
  return [flight[0], flight[1] + 0.62, flight[2] + 1.8 * pan];
};

const cameraShots = [
  { from: [-6.3, 1.7, 4.0] as Point3, to: [-5.8, 1.9, 4.3] as Point3 },
  { from: [10.6, -3.3, 4.0] as Point3, to: [10.0, -3.1, 4.3] as Point3 },
  { from: [12, 8.0, 4.0] as Point3, to: [50, 34, 4.3] as Point3 },
] as const;

const stellarShotOffsets = [
  { from: [-18, -5, 28] as Point3, to: [-3, -3, 14] as Point3 },
  { from: [22, 11, 22] as Point3, to: [7, 8, 19] as Point3 },
  { from: [2, 5, -26] as Point3, to: [-18, 7, -24] as Point3 },
] as const;

export const defaultCameraPosition = (seconds: number): Point3 => {
  if (isIdentityCloseup(seconds)) return identityCloseCameraPosition(seconds);
  if (isSecondMacro(seconds)) return secondMacroCameraPosition(seconds);
  const pass = passIndexAt(seconds);
  const passSeconds = seconds % PASS_DURATION;
  const flight = flightPosition(passSeconds);
  if (pass === POV_PASS) return onboardCameraPosition(seconds);
  if (pass === WIDE_PASS)
    return [-125 + 1.5 * passSeconds, 45 + 0.7 * passSeconds, 130];
  if (pass === 3) return sideTrackCameraPosition(flight, passSeconds);
  if (pass === 4) return oppositeSideCameraPosition(flight, passSeconds);
  if (pass >= 5) {
    const shot = stellarShotOffsets[pass - 5];
    const progress = passSeconds / PASS_DURATION;
    return [
      flight[0] + shot.from[0] + (shot.to[0] - shot.from[0]) * progress,
      flight[1] + shot.from[1] + (shot.to[1] - shot.from[1]) * progress,
      flight[2] + shot.from[2] + (shot.to[2] - shot.from[2]) * progress,
    ];
  }
  const shot = cameraShots[pass];
  const progress = passSeconds / PASS_DURATION;
  const blend = (from: number, to: number) => from + (to - from) * progress;
  return [
    blend(shot.from[0], shot.to[0]),
    blend(shot.from[1], shot.to[1]),
    blend(shot.from[2], shot.to[2]),
  ];
};

export const defaultCameraTarget = (seconds: number): Point3 => {
  if (isIdentityCloseup(seconds)) return identityCloseCameraTarget(seconds);
  if (isSecondMacro(seconds)) return secondMacroCameraTarget(seconds);
  const pass = passIndexAt(seconds);
  const passSeconds = seconds % PASS_DURATION;
  const flight = flightPosition(passSeconds);
  if (pass === POV_PASS) return onboardCameraTarget(seconds);
  if (pass === WIDE_PASS) return [0, 0, 0];
  if (pass === 3) return sideTrackLookTarget(flight, passSeconds);
  if (pass === 4) return oppositeSideLookTarget(flight, passSeconds);
  if (pass >= 5) {
    const pan = passSeconds / PASS_DURATION - 0.5;
    return [flight[0] - pan * 1.6, flight[1] + 0.62, flight[2] + pan * 1.2];
  }
  return [flight[0], flight[1] + 0.62, flight[2]];
};
