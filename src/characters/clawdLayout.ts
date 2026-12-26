export type ClawdPoint = [number, number, number];
export type ClawdPose = "standing" | "seated";
export type ClawdArmTargets = Partial<
  Record<
    "left" | "right",
    {
      hand: ClawdPoint;
      elbow: ClawdPoint;
    }
  >
>;
/** Metres; front is +Z. Silhouette follows the user's coral Clawd reference.
 * Seated origin is the seat surface; standing origin is the floor. */
export const CLAWD = {
  color: "#d97757",
  width: 0.56,
  height: 0.4,
  depth: 0.22,
  legWidth: 0.07,
  legLength: 0.14,
  legCenters: [-0.245, -0.105, 0.105, 0.245],
  armWidth: 0.1,
  palmWidth: 0.12,
  armRestHeight: 0.312,
  handForward: 0.35,
  handSide: 0.35,
  breathSeconds: 3.8,
} as const;

/** Bulges the torso, with zero displacement on its seated base. Every vertex
 * comes from its rest position, so arbitrary/repeated seeks cannot accumulate. */
export const clawdBodyPoint = (
  p: ClawdPoint,
  seconds: number,
  strength = 1,
): ClawdPoint => {
  const breath =
    ((1 - Math.cos((seconds * Math.PI * 2) / CLAWD.breathSeconds)) / 2) *
    strength;
  const y = Math.max(0, Math.min(1, p[1] / CLAWD.height));
  const profile = Math.sin(Math.PI * y);
  return [
    p[0] * (1 + 0.016 * breath * profile),
    y * CLAWD.height + 0.003 * breath * y,
    p[2] * (1 + 0.045 * breath * profile),
  ];
};

export const clawdPose = (
  pose: ClawdPose,
  armRestHeight: number = CLAWD.armRestHeight,
  targets: ClawdArmTargets = {},
) => {
  const seated = pose === "seated";
  // The seated torso rests on four horizontal thighs, not inside the chair.
  const base = seated ? 0.06 : CLAWD.legLength;
  const arms = [-1, 1].map((side) => {
    const height = seated ? armRestHeight + CLAWD.armWidth / 2 : base + 0.22;
    return {
      shoulder: [side * 0.26, height, 0] as ClawdPoint,
      elbow:
        targets[side < 0 ? "left" : "right"]?.elbow ??
        ([side * CLAWD.handSide, height, 0.035] as ClawdPoint),
      hand:
        targets[side < 0 ? "left" : "right"]?.hand ??
        ([
          side * (seated ? CLAWD.handSide : 0.36),
          height,
          seated ? CLAWD.handForward : 0.035,
        ] as ClawdPoint),
    };
  });
  const legs = CLAWD.legCenters.map((x) =>
    seated
      ? {
          thigh: [x * 0.82, 0.035, 0.13] as ClawdPoint,
          thighSize: [CLAWD.legWidth, 0.07, 0.26] as ClawdPoint,
          foot: [x * 0.82, -0.035, 0.225] as ClawdPoint,
          footSize: [CLAWD.legWidth, 0.14, 0.07] as ClawdPoint,
        }
      : {
          thigh: [x, 0.105, 0] as ClawdPoint,
          thighSize: [CLAWD.legWidth, 0.07, CLAWD.depth] as ClawdPoint,
          foot: [x, 0.07, 0] as ClawdPoint,
          footSize: [
            CLAWD.legWidth,
            CLAWD.legLength,
            CLAWD.depth,
          ] as ClawdPoint,
        },
  );
  return { base, arms, legs };
};
