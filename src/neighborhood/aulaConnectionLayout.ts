import { Vector3 } from "three";
import { AULA_SERVICE, type AulaRegistration } from "./aulaLayout.ts";
import { hallwayWorld, NORTH_HALLWAY } from "./northHallwayLayout.ts";
import { northReferenceX } from "./schoolInteriorDatum.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import { AULA_KITCHEN } from "./aulaKitchenLayout.ts";
export const SERVICE_CONNECTION = {
  doorColor: "#842d37",
  frameColor: "#802731",
  duration: 36,
} as const;
export const aulaHallPoint = (r: AulaRegistration, p: readonly number[]) => {
  const d = hallwayWorld(p).sub(r.origin);
  return new Vector3(d.dot(r.east), d.y, d.dot(r.south));
};
const serviceFloorHeight = (r: AulaRegistration, x: number) =>
  aulaHallPoint(r, [NORTH_HALLWAY.start, 0, NORTH_HALLWAY.guideZ]).y + x * 0;
/** @internal Test/build inspection API; retained outside the render graph. */
export const serviceFloorSurface = (r: AulaRegistration, x: number) =>
  serviceFloorHeight(r, x) + 0.006;
const createBoxes = () => {
  const boxes: FacadeBox[] = [];
  const add = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = "#eef2f1",
  ) => {
    if (w > 0 && h > 0 && d > 0)
      boxes.push({ position: [x, y, z], scale: [w, h, d], color });
  };
  return { boxes, add };
};
export const serviceRoomShell = (r: AulaRegistration, cutaway = false) => {
  const s = AULA_SERVICE.room,
    d = AULA_SERVICE.corridorDoor,
    b = AULA_KITCHEN.backstage,
    east = r.width - s.eastInset,
    { boxes, add } = createBoxes();
  add(
    (s.west + east) / 2,
    -0.08,
    (s.front + s.back) / 2,
    east - s.west,
    0.16,
    s.front - s.back,
    "#b6bfc0",
  );
  for (const [a, c] of [
    [s.west - 0.06, b.openingX - b.openingWidth / 2],
    [b.openingX + b.openingWidth / 2, east + 0.06],
  ])
    add((a + c) / 2, s.height / 2, s.back - 0.06, c - a, s.height, 0.12);
  add(
    b.openingX,
    (s.height + 2.08) / 2,
    s.back - 0.06,
    b.openingWidth,
    s.height - 2.08,
    0.12,
  );
  add(
    s.west - 0.06,
    s.height / 2,
    (s.front + s.back) / 2,
    0.12,
    s.height,
    s.front - s.back,
  );
  for (const [a, c] of [
    [s.back, d.z - d.width / 2],
    [d.z + d.width / 2, s.front],
  ])
    add(east + 0.06, s.height / 2, (a + c) / 2, 0.12, s.height, c - a);
  add(
    east + 0.06,
    (s.height + d.height) / 2,
    d.z,
    0.12,
    s.height - d.height,
    d.width,
  );
  if (!cutaway)
    add(
      (s.west + east) / 2,
      s.height + 0.04,
      (s.front + s.back) / 2,
      east - s.west,
      0.08,
      s.front - s.back,
      "#f3f5f4",
    );
  return boxes;
};
export const backstageShell = (cutaway = false) => {
  const b = AULA_KITCHEN.backstage,
    { boxes, add } = createBoxes();
  add(
    (b.west + b.east) / 2,
    -0.074,
    (b.back + b.front) / 2,
    b.east - b.west,
    0.16,
    b.front - b.back,
    "#d4dcd9",
  );
  for (const x of [b.west - 0.06, b.east + 0.06])
    add(
      x,
      b.height / 2,
      (b.back + b.front) / 2,
      0.12,
      b.height,
      b.front - b.back,
    );
  add(
    (b.west + b.east) / 2,
    b.height / 2,
    b.back - 0.06,
    b.east - b.west + 0.24,
    b.height,
    0.12,
  );
  if (!cutaway)
    add(
      (b.west + b.east) / 2,
      b.height + 0.04,
      (b.back + b.front) / 2,
      b.east - b.west,
      0.08,
      b.front - b.back,
      "#f1f3eb",
    );
  return boxes;
};
/** The marked end door is now directly on the common hallway/service boundary. */
export const serviceConnectionLayout = (r: AulaRegistration) => {
  const east = r.width - AULA_SERVICE.room.eastInset,
    z = AULA_SERVICE.corridorDoor.z;
  const hallLeft = aulaHallPoint(r, [
      NORTH_HALLWAY.start,
      0,
      NORTH_HALLWAY.guideZ - 0.52,
    ]),
    hallRight = aulaHallPoint(r, [
      NORTH_HALLWAY.start,
      0,
      NORTH_HALLWAY.guideZ + 0.52,
    ]);
  return {
    east,
    west: east,
    north: z - 0.52,
    south: z + 0.52,
    farEast: east,
    floorY: 0,
    ceiling: AULA_SERVICE.room.height,
    hallLeft,
    hallRight,
    walls: [] as FacadeBox[],
  };
};
export const serviceDoorPose = (r: AulaRegistration, open: number) => ({
  hinge: [
    r.width - AULA_SERVICE.room.eastInset + 0.045,
    0,
    AULA_SERVICE.corridorDoor.z - AULA_SERVICE.corridorDoor.width / 2 + 0.025,
  ] as [number, number, number],
  angle: (Math.max(0, Math.min(1, open)) * Math.PI) / 2,
  width: AULA_SERVICE.corridorDoor.width - 0.05,
  height: AULA_SERVICE.corridorDoor.height,
});
/** @internal Test/build inspection API; retained outside the render graph. */
export const serviceWalkPoints = (r: AulaRegistration) => [
  aulaHallPoint(r, [northReferenceX(5.05), 1.6, NORTH_HALLWAY.guideZ]),
  aulaHallPoint(r, [NORTH_HALLWAY.start + 1.5, 1.6, NORTH_HALLWAY.guideZ]),
  new Vector3(10.6, 1.6, AULA_SERVICE.corridorDoor.z),
  new Vector3(10.6, 1.6, -0.72),
  new Vector3(7.7, 1.6, -0.72),
  new Vector3(7.7, 1.6, -3.2),
  new Vector3(8.1, 1.6, -3.65),
  new Vector3(8.1, 1.6, -5.35),
];
export const distancePathPosition = (points: Vector3[], distance: number) => {
  for (let i = 1; i < points.length; i++) {
    const length = points[i].distanceTo(points[i - 1]);
    if (distance <= length)
      return points[i - 1]
        .clone()
        .lerp(points[i], Math.max(0, distance / length));
    distance -= length;
  }
  return points.at(-1)!.clone();
};
export const serviceConnectionCamera = (
  r: AulaRegistration,
  seconds: number,
  reverse = false,
) => {
  const points = serviceWalkPoints(r);
  if (reverse) points.reverse();
  const total = points
      .slice(1)
      .reduce((sum, p, i) => sum + p.distanceTo(points[i]), 0),
    distance =
      total * Math.max(0, Math.min(1, seconds / SERVICE_CONNECTION.duration));
  const eye = distancePathPosition(points, distance),
    ahead = distancePathPosition(points, Math.min(total, distance + 0.9));
  if (ahead.distanceTo(eye) < 0.01)
    ahead
      .copy(eye)
      .add(eye.clone().sub(distancePathPosition(points, total - 0.8)));
  return { eye: eye.toArray(), target: ahead.toArray(), fov: 76 };
};
export const serviceWalkDoorOpen = (
  r: AulaRegistration,
  seconds: number,
  reverse = false,
) => {
  const eye = serviceConnectionCamera(r, seconds, reverse).eye,
    distance = Math.hypot(
      eye[0] - (r.width - AULA_SERVICE.room.eastInset),
      eye[2] - AULA_SERVICE.corridorDoor.z,
    );
  return Math.max(0, Math.min(1, (3 - distance) / 1.2));
};
