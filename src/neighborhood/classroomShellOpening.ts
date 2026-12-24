import { Vector3 } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import {
  classroomBayAt,
  classroomRegistration,
  type ClassroomRegistration,
} from "./classroomLayout.ts";

/** Duplicate LoD part boundary faces below roof step 94, NOT exterior wall 14.
 * Retain every part outside this room's upper-floor bay connection. Source stays intact. */
const CLASSROOM_BAY_DIVIDER_OFFSETS = [441, 450, 2403, 2412] as const;

export const classroomBayWallRemainder = (
  source: number[],
  offset: number,
  r: ClassroomRegistration,
): number[] => {
  if (!(CLASSROOM_BAY_DIVIDER_OFFSETS as readonly number[]).includes(offset))
    return source.slice(offset, offset + 9);
  type Point = { world: Vector3; x: number; y: number; z: number };
  const point = (world: Vector3): Point => {
    const p = world.clone().sub(r.origin);
    return { world, x: p.dot(r.east), y: p.y, z: p.dot(r.south) };
  };
  let polygon = [0, 3, 6].map((j) =>
    point(new Vector3(...source.slice(offset + j, offset + j + 3))),
  );
  if (polygon.some((p) => Math.abs(p.z - classroomBayAt(r, p.x)) > 0.01))
    throw new Error("Classroom bay divider source registration changed");
  const retained: number[] = [];
  const emit = (p: Point[]) => {
    for (let i = 1; i < p.length - 1; i++)
      retained.push(
        ...p[0].world.toArray(),
        ...p[i].world.toArray(),
        ...p[i + 1].world.toArray(),
      );
  };
  const planes = [
    (p: Point) => p.x,
    (p: Point) => r.width - p.x,
    (p: Point) => p.y + 0.035,
    (p: Point) =>
      r.lowCeiling.c + r.lowCeiling.a * p.x + r.lowCeiling.b * p.z - p.y,
  ];
  for (const distance of planes) {
    if (!polygon.length) break;
    const inside: Point[] = [],
      outside: Point[] = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i],
        b = polygon[(i + 1) % polygon.length];
      const da = distance(a),
        db = distance(b);
      (da >= 0 ? inside : outside).push(a);
      if (da >= 0 !== db >= 0) {
        const crossing = point(a.world.clone().lerp(b.world, da / (da - db)));
        inside.push(crossing);
        outside.push(crossing);
      }
    }
    emit(outside);
    polygon = inside;
  }
  return retained;
};

/** @internal Test/build inspection API; retained outside the render graph. */
export const classroomBaySourceRegistration = (data: NeighborhoodData) => {
  const r = classroomRegistration(data);
  return {
    sourceTriangleOffsets: [...CLASSROOM_BAY_DIVIDER_OFFSETS],
    roomWidth: r.width,
    floor: r.floor,
    scope:
      "Render-only opening below low ceiling, within this classroom width; original LoD arrays unchanged.",
  };
};
