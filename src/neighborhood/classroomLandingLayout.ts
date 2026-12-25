import { Vector3 } from "three";
import {
  classroomBayAt,
  classroomDoors,
  classroomRegistration,
  classroomWorldPoint,
} from "./classroomLayout.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";

export const CLASSROOM_PLATE = {
  room: "Raum 306",
  lines: ["Klasse 10", "und Tibik"],
  width: 0.184,
  height: 0.178,
  frame: 0.009,
} as const;
export const classroomLandingLayout = (data: NeighborhoodData) => {
  const room = classroomRegistration(data),
    door = classroomDoors(room).find((d) => d.wall === "east")!;
  // Fit the U holder entirely on the retained north pier, outside the jamb.
  const jambNorth = door.center - door.width / 2 - 0.0555;
  const plateZ = jambNorth / 2;
  return {
    room,
    door,
    plateCenter: [room.width + 0.146, 1.52, plateZ] as const,
    floor: {
      left: room.width,
      right: room.width + 1.7,
      north: 0,
      south: classroomBayAt(room, room.width),
    },
    holderWidth: CLASSROOM_PLATE.width + 2 * CLASSROOM_PLATE.frame,
    jambNorth,
  };
};
export const classroomDoorCamera = (
  data: NeighborhoodData,
  seconds: number,
  inspection = false,
) => {
  const l = classroomLandingLayout(data),
    r = l.room;
  const t = Math.max(0, Math.min(1, seconds / 3)),
    u = t * t * (3 - 2 * t);
  const eye = inspection
    ? [r.width + 1.55, 1.6, l.door.center + 0.45]
    : [
        r.width + 1.6 - 0.654 * u,
        l.plateCenter[1] + 0.08 * (1 - u),
        (l.door.center + 0.05) * (1 - u) + 0.07 * u,
      ];
  const target = inspection
    ? [r.width + 0.12, 1.35, 0.46]
    : // Approach around the plate from south to north: yaw turns left toward the
      // door while the label stays centered in the reaction-safe portrait area.
      [...l.plateCenter];
  return {
    eye: classroomWorldPoint(r, eye),
    target: classroomWorldPoint(r, target),
    fov: inspection ? 58 : 58 - 16 * u,
    plate: new Vector3(...l.plateCenter),
  };
};
