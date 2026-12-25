import { Vector3 } from "three";
import {
  AULA,
  aulaDoors,
  aulaRegistration,
  type AulaRegistration,
} from "./aulaLayout.ts";
import { aulaHallPoint, distancePathPosition } from "./aulaConnectionLayout.ts";
import { courtyardPanels } from "./schoolCourtyardLayout.ts";
import { NORTH_HALLWAY, NORTH_SERVICE_PORTAL } from "./northHallwayLayout.ts";
import { northReferenceX } from "./schoolInteriorDatum.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import type { HallwayBox } from "./northHallwayLayout.ts";
import { guidanceStripLayout } from "./guidanceStripLayout.ts";
import {
  westGroundHallRegistration,
  WEST_GROUND_HALL,
} from "./westGroundHallLayout.ts";
export const WEST_HALL = {
  courtyardWall: 64,
  stairWall: 97,
  height: 2.67,
  aquariumZ: 7.55,
  boardZ: 10.15,
  boardWidth: 1.82,
  boardHeight: 1.85,
  boardY: 1.38,
  brailleRadius: 0.032,
  plant: {
    z: 8.85,
    height: 1.6,
    crownRadius: 0.34,
    potHeight: 0.48,
    windScale: 0.3,
  },
  duration: 36,
} as const;
export const westHallLayout = (data: NeighborhoodData, cutaway = false) => {
  const r = aulaRegistration(data),
    panels = courtyardPanels(data.schoolCourtyardFacades, data),
    panel = panels.find((p) => p.source.sourceWallIndex === 64)!,
    stair = panels.find((p) => p.source.sourceWallIndex === 97)!;
  const toLocal = (p: readonly number[]) => {
    const v = new Vector3(...p).sub(r.origin);
    return new Vector3(v.dot(r.east), v.y, v.dot(r.south));
  };
  const edge = panel.source.points.map(toLocal),
    stairEdge = stair.source.points.map(toLocal);
  const west = r.width + AULA.wallInset + 0.04,
    east = Math.min(...edge.map((p) => p.x)) - 0.12,
    width = east - west,
    center = (west + east) / 2;
  const north = aulaHallPoint(r, [
      NORTH_SERVICE_PORTAL.x,
      0,
      NORTH_HALLWAY.south,
    ]).z,
    stairFront = Math.min(...stairEdge.map((p) => p.z)),
    back = Math.max(...stairEdge.map((p) => p.z)) - 0.1;
  // Continue across the open T junction to the existing north-hall guide edge.
  // Solve in the shared registration because the two block axes differ slightly.
  const guideEdge = aulaHallPoint(r, [
      NORTH_SERVICE_PORTAL.x,
      0,
      NORTH_HALLWAY.guideZ + NORTH_HALLWAY.guideWidth / 2,
    ]),
    guideDirection = aulaHallPoint(r, [
      NORTH_SERVICE_PORTAL.x + 1,
      0,
      NORTH_HALLWAY.guideZ + NORTH_HALLWAY.guideWidth / 2,
    ]).sub(guideEdge),
    guideStart =
      guideEdge.z +
      ((center - guideEdge.x) * guideDirection.z) / guideDirection.x -
      0.008;
  const boxes: HallwayBox[] = [],
    trim: HallwayBox[] = [],
    tiles: HallwayBox[] = [];
  const add = (
    list: HallwayBox[],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = "#e2e3d8",
  ) => {
    if (w > 0 && h > 0 && d > 0)
      list.push({ position: [x, y, z], scale: [w, h, d], color });
  };
  add(
    boxes,
    center,
    -0.07,
    (north + stairFront + 0.3) / 2,
    width,
    0.14,
    stairFront + 0.3 - north,
    "#8b958a",
  );
  for (let z = north; z < stairFront + 0.3; z += 0.34)
    for (let x = west; x < east; x += 0.34) {
      const w = Math.min(0.34, east - x),
        d = Math.min(0.34, stairFront + 0.3 - z);
      add(
        tiles,
        x + w / 2,
        0.003,
        z + d / 2,
        w - 0.004,
        0.006,
        d - 0.004,
        Math.round((z - north) / 0.34) % 3 === 0 ? "#a9afa1" : "#a0a999",
      );
    }
  const gates = aulaDoors(r).filter((d) => d.wall === "east" && d.bottom === 0);
  let z = north;
  for (const d of gates) {
    const a = d.u - d.width / 2,
      b = d.u + d.width / 2;
    add(
      boxes,
      west - 0.06,
      WEST_HALL.height / 2,
      (z + a) / 2,
      0.12,
      WEST_HALL.height,
      a - z,
    );
    add(
      boxes,
      west - 0.06,
      (WEST_HALL.height + d.height) / 2,
      d.u,
      0.12,
      WEST_HALL.height - d.height,
      d.width,
    );
    z = b;
  }
  add(
    boxes,
    west - 0.06,
    WEST_HALL.height / 2,
    (z + back) / 2,
    0.12,
    WEST_HALL.height,
    back - z,
  );
  add(
    boxes,
    east + 0.055,
    WEST_HALL.height / 2,
    (north - 0.18) / 2,
    0.11,
    WEST_HALL.height,
    -0.18 - north,
  );
  // Interior spandrel below the shared main-level glazing; lower courtyard doors
  // remain on their separate lower level rather than becoming an indoor fall.
  add(
    boxes,
    east + 0.035,
    0.33,
    (stairFront - 0.18) / 2,
    0.07,
    0.66,
    stairFront + 0.18,
  );
  if (!cutaway)
    add(
      boxes,
      center,
      WEST_HALL.height + 0.045,
      (north + stairFront) / 2,
      width,
      0.09,
      stairFront - north,
      "#ecece1",
    );
  // Hall-side casings/pulls belong to the same existing Aula leaves/openings.
  for (const d of gates) {
    for (const s of [-1, 1]) {
      add(
        trim,
        west - 0.008,
        d.height / 2,
        d.u + s * (d.width / 2 + 0.065),
        0.09,
        d.height + 0.13,
        0.13,
        "#b58d57",
      );
      add(
        trim,
        west + 0.014,
        1.05,
        d.u + s * 0.1,
        0.075,
        0.29,
        0.025,
        "#c5cbc4",
      );
    }
    add(
      trim,
      west - 0.008,
      d.height + 0.065,
      d.u,
      0.09,
      0.13,
      d.width + 0.26,
      "#b58d57",
    );
  }
  const groundHall = westGroundHallRegistration(data);
  const lowerWorld = r.origin
    .clone()
    .addScaledVector(r.east, center)
    .addScaledVector(r.south, back - 0.08);
  const steps: HallwayBox[] = [],
    up = AULA.balconyFloor - r.floor,
    down =
      groundHall.planeAt(lowerWorld.x, lowerWorld.z) +
      WEST_GROUND_HALL.finish -
      r.floor,
    front = stairFront + 0.31,
    turn = back - 0.72,
    lane = width / 2,
    left = west + width / 4,
    right = east - width / 4;
  // Facing south from the corridor, east/right X is the viewer's LEFT.
  const flights = [
    { x: right, z0: front, z1: turn, y0: 0, y1: up / 2, count: 9 },
    { x: left, z0: turn, z1: front, y0: up / 2, y1: up, count: 9 },
    { x: left, z0: front, z1: turn, y0: 0, y1: down, count: 12 },
  ];
  const flight = (
    x: number,
    start: number,
    end: number,
    y0: number,
    y1: number,
    n: number,
  ) => {
    for (let i = 0; i < n; i++) {
      const depth = Math.abs(end - start) / n,
        y = y0 + ((y1 - y0) * (i + 1)) / n;
      add(
        steps,
        x,
        y - 0.065,
        start + ((end - start) * (i + 0.5)) / n,
        lane,
        0.13,
        depth + 0.003,
        "#b2b8ab",
      );
    }
  };
  for (const f of flights) flight(f.x, f.z0, f.z1, f.y0, f.y1, f.count);
  for (const y of [up / 2, down])
    add(
      steps,
      center,
      y - 0.07,
      (turn + back) / 2,
      width - 0.18,
      0.14,
      back - turn,
      "#a7afa0",
    );
  add(
    steps,
    center,
    up - 0.07,
    stairFront + 0.15,
    width - 0.18,
    0.14,
    0.3,
    "#a7afa0",
  );
  return {
    r,
    panel,
    stair,
    west,
    east,
    width,
    center,
    north,
    stairFront,
    back,
    boxes,
    trim,
    tiles,
    steps,
    up,
    down,
    front,
    turn,
    left,
    right,
    lane,
    flights,
    guidance: guidanceStripLayout({
      centerX: center,
      startZ: guideStart,
      endZ: stairFront - 0.15,
      floorAt: () => 0.006,
    }),
  };
};
export const westHallWalkCamera = (
  r: AulaRegistration,
  seconds: number,
  reverse = false,
) => {
  const points = [
    aulaHallPoint(r, [northReferenceX(5.05), 1.6, NORTH_HALLWAY.guideZ]),
    aulaHallPoint(r, [NORTH_SERVICE_PORTAL.x, 1.6, NORTH_HALLWAY.guideZ]),
    new Vector3(r.width + 1.7, 1.6, -0.7),
    new Vector3(r.width + 1.7, 1.6, 6),
    new Vector3(r.width + 1.7, 1.6, 13),
    new Vector3(r.width + 1.7, 1.6, 14.7),
  ];
  if (reverse) points.reverse();
  const total = points
      .slice(1)
      .reduce((sum, p, i) => sum + p.distanceTo(points[i]), 0),
    distance = total * Math.max(0, Math.min(1, seconds / WEST_HALL.duration)),
    eye = distancePathPosition(points, distance),
    ahead = distancePathPosition(points, Math.min(total, distance + 1));
  if (ahead.distanceTo(eye) < 0.01)
    ahead
      .copy(eye)
      .add(eye.clone().sub(distancePathPosition(points, total - 0.8)));
  return { eye: eye.toArray(), target: ahead.toArray(), fov: 74 };
};
