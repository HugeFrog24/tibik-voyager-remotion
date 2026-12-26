import { Vector3 } from "three";
/** Original crow silhouette, metres; forward +Z. Feather fingers are real mesh. */
export const CROW_WING_OUTLINE = [
  [0, 0.08],
  [0.2, 0.15],
  [0.42, 0.18],
  [0.62, 0.12],
  [0.82, 0.04],
  [0.75, -0.015],
  [0.84, -0.04],
  [0.73, -0.075],
  [0.8, -0.105],
  [0.68, -0.14],
  [0.73, -0.17],
  [0.61, -0.185],
  [0.56, -0.22],
  [0.4, -0.24],
  [0.2, -0.16],
  [0, -0.08],
] as const;
export const crowWingPoint = (
  radius: number,
  chord: number,
  side: number,
  seconds: number,
  phase = 0,
  wingbeat = 3.1,
) => {
  const beat = seconds * Math.PI * 2 * wingbeat + phase;
  const shoulder = 0.65 * Math.sin(beat),
    flex = 0.22 + 0.5 * Math.sin(beat - 0.8),
    elbow = 0.3;
  let x = radius,
    y = 0;
  if (radius > elbow) {
    const d = radius - elbow;
    x = elbow + d * Math.cos(flex);
    y = d * Math.sin(flex);
  }
  y += 0.08 * Math.sin(beat + 1.2) * (radius / 0.84) ** 3;
  const px = x * Math.cos(shoulder) - y * Math.sin(shoulder),
    py = x * Math.sin(shoulder) + y * Math.cos(shoulder);
  return new Vector3(
    side * (0.1 + px),
    0.035 + py,
    chord + 0.025 * Math.sin(beat + radius * 3) * (radius / 0.84) ** 2,
  );
};
