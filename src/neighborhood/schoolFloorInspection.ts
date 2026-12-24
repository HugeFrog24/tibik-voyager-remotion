import { Vector3 } from "three";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import { SCHOOL_BUILDING_ID } from "./schoolRoofLayout.ts";
import { SCHOOL_MAIN_FLOOR } from "./schoolInteriorDatum.ts";
import { SCHOOL_NORTH } from "./schoolNorthLayout.ts";
import { AULA, aulaRegistration } from "./aulaLayout.ts";
import { classroomRegistration } from "./classroomLayout.ts";
import { classroomBayWallRemainder } from "./classroomShellOpening.ts";
import { aulaCellarLayout } from "./aulaCellarLayout.ts";
import {
  AULA_EAST_DOOR_OFFSETS,
  AULA_NORTH_DOOR_OFFSETS,
  AULA_KITCHEN_BOUNDARY_OFFSETS,
  WEST_HALL_JUNCTION_OFFSETS,
  WEST_STAIR_JUNCTION_OFFSETS,
  aulaShellWallRemainder,
} from "./aulaShellOpening.ts";

import {
  westGroundHallRegistration,
  westGroundWallRemainder,
  WEST_GROUND_BOUNDARY_OFFSETS,
} from "./westGroundHallLayout.ts";

export type SchoolInspectionFloor = -1 | 0 | 1 | 2 | 3 | 4;
export type PlanSegment = readonly [number, number, number, number];
const key = (x: number, z: number) =>
  `${Math.round(x * 10000)},${Math.round(z * 10000)}`;
const segmentKey = ([a, b, c, d]: PlanSegment) =>
  [key(a, b), key(c, d)].sort().join("/");

/** Render-only horizontal section. Never rewrites the survey or adds rooms. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const horizontalWallSection = (
  positions: readonly number[],
  height: number,
): PlanSegment[] => {
  const found = new Map<string, PlanSegment>();
  for (let i = 0; i < positions.length; i += 9) {
    const points = [0, 3, 6].map(
      (j) => new Vector3(...positions.slice(i + j, i + j + 3)),
    );
    const hits: Vector3[] = [];
    for (let n = 0; n < 3; n++) {
      const a = points[n],
        b = points[(n + 1) % 3],
        da = a.y - height,
        db = b.y - height;
      if (Math.abs(da) < 1e-8) hits.push(a);
      if (da * db < 0) hits.push(a.clone().lerp(b, da / (da - db)));
    }
    const unique = [...new Map(hits.map((p) => [key(p.x, p.z), p])).values()];
    if (unique.length !== 2 || unique[0].distanceTo(unique[1]) < 1e-6) continue;
    const [a, b] = unique,
      s: PlanSegment = [a.x, a.z, b.x, b.z];
    found.set(segmentKey(s), s);
  }
  return [...found.values()];
};
const footprintEdges = (positions: readonly number[]): PlanSegment[] => {
  const edges = new Map<string, { segment: PlanSegment; count: number }>();
  for (let i = 0; i < positions.length; i += 9)
    for (let n = 0; n < 3; n++) {
      const a = i + n * 3,
        b = i + ((n + 1) % 3) * 3;
      const segment: PlanSegment = [
          positions[a],
          positions[a + 2],
          positions[b],
          positions[b + 2],
        ],
        k = segmentKey(segment);
      const edge = edges.get(k);
      if (edge) edge.count++;
      else edges.set(k, { segment, count: 1 });
    }
  return [...edges.values()].filter((e) => e.count === 1).map((e) => e.segment);
};
export const planRibbons = (
  segments: readonly PlanSegment[],
  height: number,
  width: number,
) => {
  const positions: number[] = [];
  for (const [ax, az, bx, bz] of segments) {
    const length = Math.hypot(bx - ax, bz - az);
    if (length < 1e-6) continue;
    const dx = ((-(bz - az) / length) * width) / 2,
      dz = (((bx - ax) / length) * width) / 2;
    const a = [ax + dx, height, az + dz],
      b = [bx + dx, height, bz + dz],
      c = [bx - dx, height, bz - dz],
      d = [ax - dx, height, az - dz];
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return positions;
};
/** @internal Test/build inspection API; retained outside the render graph. */
export const floorInspectionLayers = (level: SchoolInspectionFloor) => ({
  main: level === 1,
  groundHall: level === 0,
  gym: level === 1,
  upper: level === 2,
  classroom: level === 4,
  west: level === 0 || level === 1 || level === 2,
  cellar: level === -1,
});
export const schoolFloorInspection = (
  data: NeighborhoodData,
  level: SchoolInspectionFloor,
) => {
  const school = data.buildings.find((b) => b.id === SCHOOL_BUILDING_ID)!;
  const classroom = classroomRegistration(data),
    aula = aulaRegistration(data);
  const cellar = aulaCellarLayout(data),
    groundHall = westGroundHallRegistration(data);
  // User's corrected names are occupancy assignments, not invented equal storeys.
  const ranges: Record<
    SchoolInspectionFloor,
    { bottom: number; top: number; cut: number | null }
  > = {
    [-1]: {
      bottom: cellar.floor - 0.18,
      top: SCHOOL_NORTH.origin[1] - 0.18,
      cut: null,
    },
    0: {
      bottom: Math.min(...school.ground.filter((_, i) => i % 3 === 1)) - 0.18,
      top: SCHOOL_MAIN_FLOOR - 0.18,
      cut: SCHOOL_MAIN_FLOOR - 0.25,
    },
    1: {
      bottom: SCHOOL_MAIN_FLOOR - 0.18,
      top: AULA.balconyFloor - 0.14,
      cut: SCHOOL_MAIN_FLOOR + 1.15,
    },
    2: {
      bottom: AULA.balconyFloor - 0.2,
      top: AULA.balconyFloor + 2.35,
      cut: AULA.balconyFloor + 1.15,
    },
    3: { bottom: SCHOOL_NORTH.origin[1] - 0.18, top: 30, cut: null },
    4: {
      bottom: classroom.floor - 0.18,
      top:
        classroom.floor +
        Math.max(classroom.ceilingNorth, classroom.ceilingSouth),
      cut: classroom.floor + 1.15,
    },
  };
  const band = ranges[level],
    footprint = school.ground.map((n, i) =>
      i % 3 === 1 ? band.bottom + 0.008 : n,
    );
  const offsets = new Set<number>([
    ...AULA_EAST_DOOR_OFFSETS,
    ...AULA_NORTH_DOOR_OFFSETS,
    ...AULA_KITCHEN_BOUNDARY_OFFSETS,
    ...WEST_HALL_JUNCTION_OFFSETS,
    ...WEST_STAIR_JUNCTION_OFFSETS,
  ]);
  const walls: number[] = [];
  if (band.cut !== null)
    for (let i = 0; i < school.walls.length; i += 9)
      walls.push(
        ...((WEST_GROUND_BOUNDARY_OFFSETS as readonly number[]).includes(i)
          ? westGroundWallRemainder(school.walls, i, groundHall)
          : offsets.has(i)
            ? aulaShellWallRemainder(school.walls, i, aula)
            : classroomBayWallRemainder(school.walls, i, classroom)),
      );
  const xs = school.ground.filter((_, i) => i % 3 === 0),
    zs = school.ground.filter((_, i) => i % 3 === 2);
  return {
    band,
    footprint,
    outline: footprintEdges(school.ground),
    section: band.cut === null ? [] : horizontalWallSection(walls, band.cut),
    bounds: {
      left: Math.min(...xs) - 8,
      right: Math.max(...xs) + 4,
      north: Math.min(...zs) - 8,
      south: Math.max(...zs) + 4,
    },
    layers: floorInspectionLayers(level),
    aula,
    classroom,
  };
};
export const floorPlanFrustum = (
  bounds: { left: number; right: number; north: number; south: number },
  aspect: number,
) => {
  const height = Math.max(
    bounds.south - bounds.north,
    (bounds.right - bounds.left) / aspect,
  );
  const width = height * aspect;
  return {
    x: (bounds.left + bounds.right) / 2,
    z: (bounds.north + bounds.south) / 2,
    width,
    height,
  };
};
