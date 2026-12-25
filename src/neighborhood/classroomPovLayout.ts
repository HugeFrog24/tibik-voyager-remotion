import { Euler, Quaternion, Vector3 } from "three";
import { FROG_ANATOMY, solveTwoBone, type Point3 } from "../frog/rigMath.ts";
import {
  CLASSROOM,
  classroomBoardZ,
  classroomDesks,
  classroomRegistration,
  classroomSink,
  classroomWorldPoint,
} from "./classroomLayout.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";

export const CLASSROOM_POV = {
  deskId: "P5",
  scale: 0.27,
  bodyX: 0.48,
  bodyY: 0.49,
  eyeX: 0.58,
  eyeHeight: 1.13,
} as const;
/** Clear rear corners for the two padded hands; same desk dressing in all views. */
export const CLASSROOM_HAND_RESTS = [-1, 1].map((side) => ({
  x: 0.24,
  z: side * 0.25,
  yaw: 0,
  length: 0.32,
  width: 0.29,
}));
export const classroomPovLayout = (data: NeighborhoodData, seconds: number) => {
  const room = classroomRegistration(data),
    desk = classroomDesks(room).find((d) => d.id === CLASSROOM_POV.deskId)!;
  const t = Math.max(0, Math.min(9, seconds)),
    u = t / 9;
  const point = (x: number, y: number, z: number) =>
    new Vector3(
      desk.x + Math.cos(desk.yaw) * x + Math.sin(desk.yaw) * z,
      y,
      desk.z - Math.sin(desk.yaw) * x + Math.cos(desk.yaw) * z,
    );
  // Low-frequency, frame-addressed sway: millimetres and fractions of a degree.
  const eye = point(
    CLASSROOM_POV.eyeX + 0.003 * Math.sin(t * 1.9),
    CLASSROOM_POV.eyeHeight + 0.0025 * Math.sin(t * 1.4),
    0.004 * Math.sin(t * 1.7 + 0.3),
  );
  const pan = 0.17 * Math.sin((u - 0.5) * Math.PI) + 0.012 * Math.sin(t * 1.3);
  const target = new Vector3(
    0.045,
    1.1 + 0.014 * Math.sin(t * 0.9),
    classroomBoardZ(room) + pan,
  );
  const handY = CLASSROOM.desktopTop + 0.21 * CLASSROOM_POV.scale + 0.003;
  const arms = Object.fromEntries(
    ([-1, 1] as const).map((side) => {
      const root: Point3 = [
        side * FROG_ANATOMY.shoulderX,
        1.28 + 0.006 * Math.sin(t * 1.4),
        0.02,
      ];
      const wrist: Point3 = [
        (side * 0.25) / CLASSROOM_POV.scale,
        (handY - CLASSROOM_POV.bodyY) / CLASSROOM_POV.scale,
        (CLASSROOM_POV.bodyX - 0.24) / CLASSROOM_POV.scale,
      ];
      return [
        side < 0 ? "left" : "right",
        {
          root,
          ...solveTwoBone(
            root,
            wrist,
            FROG_ANATOMY.arm.upper,
            FROG_ANATOMY.arm.forearm,
            [side * 1.8, 2, 0.3],
          ),
        },
      ];
    }),
  ) as Record<"left" | "right", { root: Point3; joint: Point3; end: Point3 }>;
  const handRotation = new Quaternion()
    .setFromEuler(new Euler(-Math.PI / 2, 0, 0))
    .toArray() as [number, number, number, number];
  return {
    room,
    desk,
    eye: classroomWorldPoint(room, eye.toArray()),
    // A fixed probe in front of the mirror avoids reading the previous render's
    // camera while React commits the new frame (or the default camera on mount).
    reflectionProbe: classroomWorldPoint(room, [
      0.8,
      classroomSink().mirrorBottom + classroomSink().mirrorHeight / 2,
      classroomSink().z,
    ]),
    target: classroomWorldPoint(room, target.toArray()),
    roll: 0.0018 * Math.sin(t * 1.1),
    fov: 90,
    arms,
    handRotations: { left: handRotation, right: handRotation },
    body: [CLASSROOM_POV.bodyX, CLASSROOM_POV.bodyY, 0] as [
      number,
      number,
      number,
    ],
    rigYaw: -Math.PI / 2,
    point,
  };
};
