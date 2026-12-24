import { springOffset, type Point3 } from "./rigMath.ts";
import { easeUnit as ease } from "../easing.ts";

type HeadKey = { at: number; pitch: number; yaw: number; roll: number };

/** Deliberate, readable looks with pauses; absolute time keeps every render deterministic. */
const HEAD_GAZE: readonly HeadKey[] = [
  { at: 0, pitch: 0, yaw: 0, roll: 0 },
  { at: 0.35, pitch: 0, yaw: 0, roll: 0 },
  { at: 1.65, pitch: 0.12, yaw: 0.46, roll: -0.1 },
  { at: 3.0, pitch: 0.12, yaw: 0.46, roll: -0.1 },
  { at: 4.3, pitch: -0.12, yaw: -0.25, roll: 0.06 },
  { at: 6.35, pitch: -0.12, yaw: -0.25, roll: 0.06 },
  { at: 7.55, pitch: 0.1, yaw: -0.46, roll: 0.1 },
  { at: 9.35, pitch: 0.1, yaw: -0.46, roll: 0.1 },
  { at: 10.5, pitch: -0.1, yaw: 0.16, roll: -0.04 },
  { at: 12.35, pitch: -0.1, yaw: 0.16, roll: -0.04 },
  { at: 13.65, pitch: 0.14, yaw: 0.48, roll: -0.1 },
  { at: 15.3, pitch: 0.14, yaw: 0.48, roll: -0.1 },
  { at: 16.6, pitch: -0.11, yaw: -0.3, roll: 0.07 },
  { at: 18.35, pitch: -0.11, yaw: -0.3, roll: 0.07 },
  { at: 19.65, pitch: -0.13, yaw: -0.45, roll: 0.12 },
  { at: 21.25, pitch: -0.13, yaw: -0.45, roll: 0.12 },
  { at: 22.5, pitch: 0.1, yaw: 0.19, roll: -0.05 },
  { at: 24.35, pitch: 0.1, yaw: 0.19, roll: -0.05 },
  { at: 25.6, pitch: 0.13, yaw: 0.46, roll: -0.11 },
  { at: 27.25, pitch: 0.13, yaw: 0.46, roll: -0.11 },
  { at: 28.5, pitch: -0.11, yaw: -0.19, roll: 0.06 },
  { at: 30.35, pitch: -0.11, yaw: -0.19, roll: 0.06 },
  { at: 31.65, pitch: -0.14, yaw: -0.46, roll: 0.11 },
  { at: 33.25, pitch: -0.14, yaw: -0.46, roll: 0.11 },
  { at: 34.5, pitch: 0.09, yaw: 0.26, roll: -0.06 },
  { at: 36.35, pitch: 0.09, yaw: 0.26, roll: -0.06 },
  { at: 37.65, pitch: 0.12, yaw: 0.47, roll: -0.1 },
  { at: 39.25, pitch: 0.12, yaw: 0.47, roll: -0.1 },
  { at: 40.5, pitch: -0.1, yaw: -0.28, roll: 0.07 },
  { at: 42.35, pitch: -0.1, yaw: -0.28, roll: 0.07 },
  { at: 43.65, pitch: -0.12, yaw: -0.44, roll: 0.11 },
  { at: 45.25, pitch: -0.12, yaw: -0.44, roll: 0.11 },
  { at: 46.5, pitch: 0.09, yaw: 0.22, roll: -0.06 },
  { at: 48.35, pitch: 0.09, yaw: 0.22, roll: -0.06 },
  { at: 49.65, pitch: 0.13, yaw: 0.47, roll: -0.1 },
  { at: 51.25, pitch: 0.13, yaw: 0.47, roll: -0.1 },
  { at: 52.5, pitch: -0.11, yaw: -0.24, roll: 0.07 },
  { at: 54, pitch: -0.11, yaw: -0.24, roll: 0.07 },
];

/** @internal Test/build inspection API; retained outside the render graph. */
export const headObservationAt = (seconds: number): Point3 => {
  if (seconds <= HEAD_GAZE[0].at) return [0, 0, 0];
  for (let index = 0; index < HEAD_GAZE.length - 1; index++) {
    const from = HEAD_GAZE[index];
    const to = HEAD_GAZE[index + 1];
    if (seconds > to.at) continue;
    const t = ease((seconds - from.at) / (to.at - from.at));
    return [
      from.pitch + (to.pitch - from.pitch) * t,
      from.yaw + (to.yaw - from.yaw) * t,
      from.roll + (to.roll - from.roll) * t,
    ];
  }
  const last = HEAD_GAZE.at(-1)!;
  return [last.pitch, last.yaw, last.roll];
};

export const headRotationAt = (seconds: number): Point3 => {
  const gaze = headObservationAt(seconds);
  const settle = springOffset(Math.max(0, seconds), 0.055, 25, 0.75, 0.26);
  return [
    gaze[0] * 1.15 + settle * 0.42,
    gaze[1] * 1.18,
    gaze[2] * 1.5 + settle * 0.16,
  ];
};
