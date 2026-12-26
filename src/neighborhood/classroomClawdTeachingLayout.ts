import { Vector3 } from "three";
import { clawdPose, type ClawdPoint } from "../characters/clawdLayout.ts";
import { solveTwoBone } from "../frog/rigMath.ts";
import { CLASSROOM_CLAWD as seat } from "./classroomClawdLayout.ts";
import {
  classroomDesks,
  classroomBoardZ,
  type ClassroomRegistration,
} from "./classroomLayout.ts";

/** Model-local teacher gesture. The rigid rod and arm move together; its tip
 * stays just in front of the green board's room-X .117 face. */
export const classroomClawdTeaching = (
  room: ClassroomRegistration,
  seconds = 0,
) => {
  const rest = clawdPose("seated", seat.armRestHeight).arms[1];
  const desk = classroomDesks(room).find((d) => d.id === seat.deskId)!;
  const toModel = (height: number, along: number) => {
    const deskTip = new Vector3(
      0.135 - desk.x,
      height,
      classroomBoardZ(room) - 0.5 + along - desk.z,
    ).applyAxisAngle(new Vector3(0, 1, 0), -desk.yaw);
    return new Vector3(
      deskTip.z,
      deskTip.y - seat.seatTop,
      seat.seatOffset - deskTip.x,
    );
  };
  // Four visible explanation points, with three deliberate relocations.
  // Point, hold, then explain the next location. C2 moves have no oscillation
  // during holds. The rigid rod retains its length as the arm follows the grip.
  const keys = [
    [0, 0, 0],
    [1.9, 0, 0],
    [2.9, 0.28, 0.43],
    [4.15, 0.28, 0.43],
    [5.2, -0.4, -0.35],
    [6.8, -0.4, -0.35],
    [7.8, -0.25, 0.1],
    [30, -0.25, 0.1],
  ];
  let height = 0,
    along = 0;
  for (let i = 1; i < keys.length; i++)
    if (seconds >= keys[i - 1][0]) {
      const a = keys[i - 1],
        b = keys[i],
        u = Math.max(0, Math.min(1, (seconds - a[0]) / (b[0] - a[0]))),
        w = u * u * u * (10 + u * (-15 + 6 * u));
      height = a[1] + (b[1] - a[1]) * w;
      along = a[2] + (b[2] - a[2]) * w;
    }
  const tip = toModel(1.56 + height, along),
    restGrip = new Vector3(0.43, 0.68, 0),
    length = toModel(1.56, 0).distanceTo(restGrip),
    grip = new Vector3(
      ...solveTwoBone(
        tip.toArray(),
        rest.shoulder,
        length,
        restGrip.distanceTo(new Vector3(...rest.shoulder)),
        restGrip.toArray(),
      ).joint,
    ),
    direction = tip.clone().sub(grip).normalize();
  const hand = grip.toArray() as ClawdPoint;
  const arm = solveTwoBone(
    rest.shoulder,
    hand,
    new Vector3(...rest.shoulder).distanceTo(new Vector3(...rest.elbow)),
    new Vector3(...rest.elbow).distanceTo(new Vector3(...rest.hand)),
    [0.5, 0.4, 0.12],
  );
  return {
    armTargets: { right: { hand, elbow: [...arm.joint] as ClawdPoint } },
    grip,
    tip,
    end: grip.clone().addScaledVector(direction, -0.12),
  };
};
