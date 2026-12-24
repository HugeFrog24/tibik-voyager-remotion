import {
  CLASSROOM_CHAIR,
  classroomBoardZ,
  classroomDesks,
  classroomDeskFootprint,
  classroomSink,
  classroomStorage,
  type ClassroomRegistration,
} from "../../src/neighborhood/classroomLayout.ts";

/** Clearance beyond actual chair back/frame bounds, not just between tabletops.
 * These working-space checks are geometric, not an accessibility certification. */
export const classroomClearanceReport = (r: ClassroomRegistration) => {
  const desks = classroomDesks(r),
    storage = classroomStorage(r);
  const chairs = desks
    .filter((d) => d.kind !== "equipment")
    .map((desk) => {
      const dx = Math.cos(desk.yaw),
        dz = -Math.sin(desk.yaw),
        reach = CLASSROOM_CHAIR.seatOffset + CLASSROOM_CHAIR.backReach,
        sink = classroomSink();
      const candidates = [
        {
          id:
            Math.abs(dx) > 0.5
              ? dx > 0
                ? "east-wall"
                : "west-wall"
              : dz > 0
                ? "south-wall"
                : "north-wall",
          distance:
            Math.abs(dx) > 0.5
              ? dx > 0
                ? r.width - desk.x
                : desk.x
              : dz > 0
                ? r.depth - desk.z
                : desk.z,
        },
      ];
      const obstacles = [
        ...desks.filter((d) => d !== desk).map(classroomDeskFootprint),
        {
          id: "east-cupboard",
          x: storage.x,
          z: storage.z + storage.width / 2,
          w: storage.depth,
          h: storage.width,
        },
        {
          id: "west-board-ledge",
          x: 0.1925,
          z: classroomBoardZ(r),
          w: 0.385,
          h: 2.9,
        },
        {
          id: "west-washbasin",
          x: sink.x,
          z: sink.z,
          w: sink.width,
          h: sink.depth,
        },
      ];
      for (const other of obstacles) {
        const x = other.x - desk.x,
          z = other.z - desk.z,
          along = x * dx + z * dz,
          cross = -x * dz + z * dx,
          halfAlong = (Math.abs(dx) * other.w + Math.abs(dz) * other.h) / 2,
          halfAcross = (Math.abs(dz) * other.w + Math.abs(dx) * other.h) / 2;
        if (
          along + halfAlong > desk.depth / 2 &&
          Math.abs(cross) < halfAcross + CLASSROOM_CHAIR.width / 2
        )
          candidates.push({ id: other.id, distance: along - halfAlong });
      }
      const obstacle = candidates.sort((a, b) => a.distance - b.distance)[0];
      const gap = obstacle.distance - reach;
      return {
        id: desk.id,
        obstruction: obstacle.id,
        rowPitchMeters: obstacle.id.startsWith("P")
          ? Math.abs(
              (desks.find((d) => d.id === obstacle.id)!.x - desk.x) * dx +
                (desks.find((d) => d.id === obstacle.id)!.z - desk.z) * dz,
            )
          : null,
        chairBackClearanceMeters: gap,
        pullbackMeters: CLASSROOM_CHAIR.pullback,
        remainingAfterPullbackMeters: gap - CLASSROOM_CHAIR.pullback,
        seatTuckedUnderDesktopMeters:
          desk.depth / 2 -
          (CLASSROOM_CHAIR.seatOffset - CLASSROOM_CHAIR.seatDepth / 2),
      };
    });
  const pupils = chairs.filter((c) => c.id.startsWith("P"));
  return {
    chairs,
    minPupilChairBackClearanceMeters: Math.min(
      ...pupils.map((c) => c.chairBackClearanceMeters),
    ),
    minPupilRemainingAfterPullbackMeters: Math.min(
      ...pupils.map((c) => c.remainingAfterPullbackMeters),
    ),
    allChairsCanPullBack: chairs.every(
      (c) => c.remainingAfterPullbackMeters > 0.04,
    ),
    units: "metres",
    scope:
      "Nominal chairs plus 0.25 m rearward travel; conservative back/frame bounds, no body or accessibility simulation.",
  };
};
