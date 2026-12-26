import { smoothstep } from "../easing.ts";
import {
  FROG_ANATOMY,
  solveTwoBone,
  springOffset,
  type Point3,
} from "./rigMath.ts";

export type FrogPose = "rest" | "wave" | "reach" | "spread";
export type FrogTargets = Partial<{
  leftHand: Point3;
  rightHand: Point3;
  leftAnkle: Point3;
  rightAnkle: Point3;
}>;
const mix = (a: Point3, b: Point3, weight: number): Point3 => [
  a[0] + (b[0] - a[0]) * weight,
  a[1] + (b[1] - a[1]) * weight,
  a[2] + (b[2] - a[2]) * weight,
];
/** Joint positions in frog-local units. Hand and ankle targets may be edited
 * per shot; the solver preserves upper/lower limb lengths. */
export const computeFrogJoints = (
  pose: FrogPose,
  timeSeconds: number,
  targets: FrogTargets = {},
  seated = false,
) => {
  const t = Math.max(0, timeSeconds);
  const wave = pose === "wave" ? smoothstep(0.65, 1.6, t) : 0;
  const spread = pose === "spread";
  const waveInertia =
    pose === "wave" && t > 0.65
      ? springOffset(t - 0.65, 0.13, 30, 0.65, 0.3)
      : 0;
  const reach = pose === "reach" ? smoothstep(0.25, 1.1, t) : 0;
  const handLeft =
    targets.leftHand ??
    (spread
      ? ([-2.12, 0.85, 0.2] as Point3)
      : mix(
          mix([-1.13, 0.05, 0.72], [-0.52, 0.93, 1.04], reach),
          [-1.25, 2.03 + 0.15 * Math.sin(t * 5) + waveInertia, 0.53],
          wave,
        ));
  const handRight =
    targets.rightHand ??
    (spread
      ? ([2.12, 0.85, 0.2] as Point3)
      : mix([1.13, 0.05, 0.72], [0.52, 0.93, 1.04], reach));
  const leftShoulder: Point3 = [-FROG_ANATOMY.shoulderX, 1.28, 0.02];
  const rightShoulder: Point3 = [FROG_ANATOMY.shoulderX, 1.28, 0.02];
  const leftHip: Point3 = [-FROG_ANATOMY.hipX, -0.63, 0.01];
  const rightHip: Point3 = [FROG_ANATOMY.hipX, -0.63, 0.01];
  const leftAnkle =
    targets.leftAnkle ??
    (spread
      ? ([-1.4, -1.95, 0.25] as Point3)
      : ([-0.93, -1.97, 0.35] as Point3));
  const rightAnkle =
    targets.rightAnkle ??
    (spread ? ([1.4, -1.95, 0.25] as Point3) : ([0.93, -1.97, 0.35] as Point3));
  return {
    leftArm: {
      root: leftShoulder,
      ...solveTwoBone(
        leftShoulder,
        handLeft,
        FROG_ANATOMY.arm.upper,
        FROG_ANATOMY.arm.forearm,
        [-1.48, 0.68, 0.19],
      ),
    },
    rightArm: {
      root: rightShoulder,
      ...solveTwoBone(
        rightShoulder,
        handRight,
        FROG_ANATOMY.arm.upper,
        FROG_ANATOMY.arm.forearm,
        [1.48, 0.68, 0.19],
      ),
    },
    leftLeg: {
      root: leftHip,
      ...solveTwoBone(
        leftHip,
        leftAnkle,
        FROG_ANATOMY.leg.thigh,
        FROG_ANATOMY.leg.shin,
        seated ? [-1.05, -0.1, 0.9] : [-1.46, -1.08, 0.07],
      ),
    },
    rightLeg: {
      root: rightHip,
      ...solveTwoBone(
        rightHip,
        rightAnkle,
        FROG_ANATOMY.leg.thigh,
        FROG_ANATOMY.leg.shin,
        seated ? [1.05, -0.1, 0.9] : [1.46, -1.08, 0.07],
      ),
    },
  };
};

