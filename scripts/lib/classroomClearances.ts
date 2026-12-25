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
        seatOffset =
          desk.kind === "teacher"
            ? CLASSROOM_CHAIR.teacherSeatOffset
            : CLASSROOM_CHAIR.seatOffset,
        chairWidth = desk.kind === "teacher" ? 0.64 : CLASSROOM_CHAIR.width,
        reach =
          seatOffset +
          (desk.kind === "teacher" ? 0.32 : CLASSROOM_CHAIR.backReach),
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
        // Slab intersection with the swept chair-width strip. Projecting the
        // entire cupboard onto an angled heading incorrectly shortened the gap.
        const pads = [
          (Math.abs(dz) * chairWidth) / 2,
          (Math.abs(dx) * chairWidth) / 2,
        ];
        let entry = 0,
          exit = Infinity;
        for (const [center, half, origin, direction, pad] of [
          [other.x, other.w / 2, desk.x, dx, pads[0]],
          [other.z, other.h / 2, desk.z, dz, pads[1]],
        ]) {
          const low = center - half - pad,
            high = center + half + pad;
          if (Math.abs(direction) < 1e-10) {
            if (origin < low || origin > high) exit = -Infinity;
          } else {
            const a = (low - origin) / direction,
              b = (high - origin) / direction;
            entry = Math.max(entry, Math.min(a, b));
            exit = Math.min(exit, Math.max(a, b));
          }
        }
        if (exit >= entry && exit > desk.depth / 2)
          candidates.push({ id: other.id, distance: entry });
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
          desk.depth / 2 - (seatOffset - CLASSROOM_CHAIR.seatDepth / 2),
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
