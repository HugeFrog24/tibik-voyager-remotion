import { Vector3 } from "three";
import {
  AULA,
  AULA_SERVICE,
  aulaWallOpenings,
  type AulaRegistration,
} from "./aulaLayout.ts";

/** Render-only door/arch/serving-hatch openings in these exact duplicate LoD part boundary faces.
 * Original source arrays and exterior hall/courtyard/roof surfaces stay intact. */
export const AULA_EAST_DOOR_OFFSETS = [729, 738, 1683, 1692] as const;
export const AULA_NORTH_DOOR_OFFSETS = [657, 666, 3420, 3429] as const;
// Duplicate internal LoD part boundary crossed by the user's enlarged kitchen.
// Clip only the room cross-section; preserve wall above/below and everywhere else.
export const AULA_KITCHEN_BOUNDARY_OFFSETS = [1206, 1215, 3267, 3276] as const;
export const WEST_HALL_JUNCTION_OFFSETS = [1638, 1656, 3438, 3456] as const;
export const WEST_STAIR_JUNCTION_OFFSETS = [1620, 1629, 2547, 2556] as const;
export const aulaShellWallRemainder = (
  source: number[],
  offset: number,
  r: AulaRegistration,
): number[] => {
  const east = (AULA_EAST_DOOR_OFFSETS as readonly number[]).includes(offset);
  const north = (AULA_NORTH_DOOR_OFFSETS as readonly number[]).includes(offset);
  const kitchen = (AULA_KITCHEN_BOUNDARY_OFFSETS as readonly number[]).includes(
    offset,
  );
  const junction = (WEST_HALL_JUNCTION_OFFSETS as readonly number[]).includes(
    offset,
  );
  const stairJunction = (
    WEST_STAIR_JUNCTION_OFFSETS as readonly number[]
  ).includes(offset);
  if (!east && !north && !kitchen && !junction && !stairJunction)
    return source.slice(offset, offset + 9);
  type Point = { world: Vector3; u: number; y: number; plane: number };
  const point = (world: Vector3): Point => {
    const d = world.clone().sub(r.origin),
      x = d.dot(r.east),
      z = d.dot(r.south);
    return {
      world,
      u: east ? z : x,
      y: d.y,
      plane: stairJunction
        ? z - 15.123
        : junction
          ? z + 0.173
          : kitchen
            ? z - (-1.623247320862089 + (x - 3.8252031238950783) * 0.0018469)
            : east
              ? x - r.width - AULA.wallInset
              : z + AULA.endInset,
    };
  };
  let polygons = [
    [0, 3, 6].map((j) =>
      point(new Vector3(...source.slice(offset + j, offset + j + 3))),
    ),
  ];
  if (polygons[0].some((p) => Math.abs(p.plane) > 0.045))
    throw new Error("Aula source door face registration changed");
  const openings = stairJunction
    ? [
        {
          u: (r.width + 0.22 + 14.7) / 2,
          width: 14.7 - (r.width + 0.22),
          bottom: 8.50 - r.floor,
          height: AULA.balconyFloor + 2.0 - 8.50,
        },
      ]
    : junction
      ? [
          {
            u: (r.width + 0.22 + 14.7) / 2,
            width: 14.7 - (r.width + 0.22),
            bottom: 0,
            height: 2.67,
          },
        ]
      : kitchen
        ? [
            {
              u:
                (AULA_SERVICE.room.west +
                  r.width -
                  AULA_SERVICE.room.eastInset) /
                2,
              width:
                r.width - AULA_SERVICE.room.eastInset - AULA_SERVICE.room.west,
              bottom: 0,
              height: AULA_SERVICE.room.height,
            },
            {
              u: (r.width + 0.22 + 14.7) / 2,
              width: 14.7 - (r.width + 0.22),
              bottom: 0,
              height: 2.67,
            },
            {
              u: (r.width - 0.14 + 58.0) / 2,
              width: 58.0 - (r.width - 0.14),
              bottom: 0,
              height: 2.67,
            },
          ]
        : aulaWallOpenings(r).filter(
            (d) => d.wall === (east ? "east" : "north"),
          );
  for (const door of openings) {
    const retained: Point[][] = [];
    for (let poly of polygons) {
      for (const distance of [
        (p: Point) => p.u - door.u + door.width / 2,
        (p: Point) => door.u + door.width / 2 - p.u,
        (p: Point) => p.y - door.bottom + 0.015,
        (p: Point) => door.bottom + door.height - p.y,
      ]) {
        if (!poly.length) break;
        const inside: Point[] = [],
          outside: Point[] = [];
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i],
            b = poly[(i + 1) % poly.length],
            da = distance(a),
            db = distance(b);
          (da >= 0 ? inside : outside).push(a);
          if (da >= 0 !== db >= 0) {
            const p = point(a.world.clone().lerp(b.world, da / (da - db)));
            inside.push(p);
            outside.push(p);
          }
        }
        if (outside.length >= 3) retained.push(outside);
        poly = inside;
      }
    }
    polygons = retained;
  }
  const result: number[] = [];
  for (const p of polygons)
    for (let i = 1; i < p.length - 1; i++)
      result.push(
        ...p[0].world.toArray(),
        ...p[i].world.toArray(),
        ...p[i + 1].world.toArray(),
      );
  return result;
};
