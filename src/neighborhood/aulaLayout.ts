import { Vector3 } from "three";
import type { FacadeBox } from "./sceneTypes.ts";
import type { NeighborhoodData } from "./neighborhoodData";
import { SCHOOL_HALL_ROOFS } from "./schoolRoofLayout.ts";
import { AULA_TERRACE_FLOOR, westPanels } from "./schoolWestLayout.ts";
import { SERVICE_DOOR_AULA_Z } from "./schoolInteriorDatum.ts";

/** Reviewable 2025 footage/sketch prototype, registered to the retained WEST hall.
 * Local X east, Z south. Furniture/partitions are interpreted, not surveyed. */
export const AULA = {
  wallInset: 0.18,
  endInset: 0.2,
  ceilingInset: 0.16,
  balconyFloor: 13.217,
  balconyDepth: 1.6,
  stageFront: 15.55,
  stageRise: 0.64,
  stageStairs: { risers: 6, tread: 0.192, landingProjection: 0.07 },
  stageWidth: 5.2,
  stageHeight: 3.25,
  piano: { x: 1.7, z: 14.8, yaw: Math.PI / 2 },
  audience: {
    banks: 2,
    rows: 8,
    columns: 10,
    aisle: 1.12,
    sideAisle: 0.72,
    rowPitch: 0.76,
    frontRow: 13.65,
  },
  chair: {
    width: 0.405,
    depth: 0.43,
    height: 0.83,
    runnerBaseHeight: 0.0335,
    glideHeight: 0.016,
  },
  diningSouthShift: 1.2,
  diningEastClusterShift: 0.55,
  trolley: { wallInset: 0.4, z: 5.55, width: 0.52, length: 0.96, height: 1.04 },
  trayRack: {
    x: 5.23,
    z: 0.42,
    yaw: 0.23,
    width: 0.62,
    depth: 0.54,
    height: 1.72,
    levels: 20,
  },
  colors: {
    plaster: "#e4e0ce",
    oak: "#b68b50",
    darkOak: "#79572f",
    parquet: "#b58c53",
    metal: "#adb7b5",
  },
} as const;

export const aulaRegistration = (data: NeighborhoodData) => {
  const [a, b, , d] = SCHOOL_HALL_ROOFS[0].corners;
  const south = new Vector3(d[0] - a[0], 0, d[2] - a[2]).normalize();
  const east = new Vector3(south.z, 0, -south.x);
  const span = new Vector3(b[0] - a[0], 0, b[2] - a[2]).dot(east);
  const run = new Vector3(d[0] - a[0], 0, d[2] - a[2]).dot(south);
  const origin = new Vector3(a[0], AULA_TERRACE_FLOOR, a[2])
    .addScaledVector(east, AULA.wallInset)
    .addScaledVector(south, AULA.endInset);
  return {
    origin,
    east,
    south,
    width: span - 2 * AULA.wallInset,
    length: run - 2 * AULA.endInset,
    floor: AULA_TERRACE_FLOOR,
    ceilingWest:
      a[1] +
      ((b[1] - a[1]) * AULA.wallInset) / span -
      AULA_TERRACE_FLOOR -
      AULA.ceilingInset,
    ceilingEast:
      b[1] -
      ((b[1] - a[1]) * AULA.wallInset) / span -
      AULA_TERRACE_FLOOR -
      AULA.ceilingInset,
    balcony: AULA.balconyFloor - AULA_TERRACE_FLOOR,
    westGlazing: westPanels(data).find((p) => p.source.profile === "aula")!,
  };
};
export type AulaRegistration = ReturnType<typeof aulaRegistration>;
export type AulaView =
  | "stage"
  | "entrances"
  | "north"
  | "balcony"
  | "map"
  | "service"
  | "trolley"
  | "rack"
  | "steps"
  | "kitchen"
  | "kitchen-map"
  | "service-walk"
  | "service-return"
  | "service-link-map"
  | "service-hall-door"
  | "west-hall"
  | "west-walk"
  | "west-return"
  | "west-map"
  | "west-stairs"
  | "west-aquarium";
/** User's revised north-wall elevation. Sizes/depth are still prototype estimates. */
export const AULA_SERVICE = {
  hatch: {
    id: "north-serving-hatch",
    wall: "north",
    u: 8.7,
    width: 2.75,
    bottom: 1.06,
    height: 1.0,
    kind: "hatch",
    double: false,
  },
  countertop: { height: 1.035, thickness: 0.05, depth: 0.56 },
  room: { west: 4.78, eastInset: 0.14, back: -4.1, front: -0.15, height: 2.18 },
  corridorDoor: { z: SERVICE_DOOR_AULA_Z, width: 1.04, height: 2.08 },
  doorPane: { width: 0.75, bottom: 0.93, height: 0.96 },
  pillar: { x: 4.58, width: 0.38, depth: 0.38, height: 2.17 },
  wardrobePavilion: {
    west: 0.23,
    east: 4.58,
    front: 1.22,
    postWidth: 0.3,
    beamHeight: 2.09,
  },
} as const;
export const aulaWardrobePavilion = () => {
  const p = AULA_SERVICE.wardrobePavilion,
    height = AULA_SERVICE.pillar.height;
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ): FacadeBox => ({ position: [x, y, z], scale: [w, h, d], color: "#ba915b" });
  const posts = [
    [p.west, 0.13],
    [p.west, p.front],
    [p.east, p.front],
  ].map(([x, z]) => box(x, height / 2, z, p.postWidth, height, p.postWidth));
  const beams = [
    box(
      (p.west + p.east) / 2,
      p.beamHeight,
      p.front,
      p.east - p.west + 0.38,
      0.17,
      0.34,
    ),
    ...[p.west, p.east].map((x) =>
      box(x, p.beamHeight, (p.front + 0.13) / 2, 0.28, 0.17, p.front + 0.2),
    ),
  ];
  return {
    posts,
    beams,
    canopy: box(
      (p.west + p.east) / 2,
      2.14,
      (p.front + 0.13) / 2,
      p.east - p.west,
      0.055,
      p.front - 0.02,
    ),
  };
};
export const aulaWorldPoint = (r: AulaRegistration, p: readonly number[]) =>
  r.origin
    .clone()
    .addScaledVector(r.east, p[0])
    .add(new Vector3(0, p[1], 0))
    .addScaledVector(r.south, p[2]);
export const aulaCeilingAt = (r: AulaRegistration, x: number) =>
  r.ceilingWest + ((r.ceilingEast - r.ceilingWest) * x) / r.width;
export const aulaStageCenter = (r: AulaRegistration) => r.width * 0.57;
export const aulaStageLanding = (r: AulaRegistration) => ({
  x: aulaStageCenter(r),
  front: AULA.stageFront - AULA.stageStairs.landingProjection,
  back: r.length,
  width: AULA.stageWidth,
  depth: r.length - AULA.stageFront + AULA.stageStairs.landingProjection,
  height: AULA.stageRise,
});
/** Full-width stage staircase. Audience poses stay fixed. */
export const aulaStageSteps = (r: AulaRegistration) =>
  Array.from({ length: AULA.stageStairs.risers - 1 }, (_, i) => ({
    x: aulaStageCenter(r),
    z:
      aulaStageLanding(r).front -
      (AULA.stageStairs.risers - 1 - i - 0.5) * AULA.stageStairs.tread,
    height: ((i + 1) * AULA.stageRise) / AULA.stageStairs.risers,
    width: AULA.stageWidth,
    depth: AULA.stageStairs.tread,
  }));
export const aulaDoors = (r: AulaRegistration) =>
  [
    {
      id: "east-north",
      wall: "east",
      u: 3.75,
      width: 2.24,
      height: 2.38,
      bottom: 0,
      double: true,
    },
    {
      id: "east-south",
      wall: "east",
      u: 13.9,
      width: 2.24,
      height: 2.38,
      bottom: 0,
      double: true,
    },
    {
      id: "balcony-corridor",
      wall: "east",
      u: 0.81,
      width: 1.04,
      height: 2.1,
      bottom: r.balcony,
      double: false,
    },
    {
      id: "north-service",
      wall: "north",
      u: 6.25,
      width: 1.04,
      height: 2.04,
      bottom: 0,
      double: false,
    },
  ] as const;
export const aulaWallOpenings = (r: AulaRegistration) => [
  ...aulaDoors(r).map((d) => ({ ...d, kind: "door" as const })),
  AULA_SERVICE.hatch,
];
export type AulaChairPlacement = {
  x: number;
  z: number;
  yaw: number;
  id: string;
};
export const aulaAudience = (r: AulaRegistration): AulaChairPlacement[] => {
  const a = AULA.audience,
    pitch = (r.width - 2 * a.sideAisle - a.aisle) / (a.banks * a.columns);
  return Array.from({ length: a.banks * a.rows * a.columns }, (_, i) => {
    const bank = Math.floor(i / (a.rows * a.columns)),
      row = Math.floor(i / a.columns) % a.rows,
      col = i % a.columns;
    return {
      id: `audience-${bank + 1}-${row + 1}-${col + 1}`,
      x: a.sideAisle + (bank * a.columns + col + 0.5) * pitch + bank * a.aisle,
      z: a.frontRow - row * a.rowPitch,
      yaw: 0,
    };
  });
};
export const aulaDining = (r: AulaRegistration) => {
  const tables = [
    ...[1.65, 3.98, r.width - 3.98, r.width - 1.65].map((x, i) => ({
      id: `dining-${i + 1}`,
      x: x - (i >= 2 ? AULA.diningEastClusterShift : 0),
      z: 2.95 + AULA.diningSouthShift,
      yaw: 0,
      width: 0.78,
      length: 2.1,
    })),
    ...[2.7, r.width - 2.7].map((x, i) => ({
      id: `dining-${i + 5}`,
      x: x - (i === 1 ? AULA.diningEastClusterShift : 0),
      z: 5.0 + AULA.diningSouthShift,
      yaw: Math.PI / 2,
      width: 0.78,
      length: 2.1,
    })),
  ];
  const chairs: AulaChairPlacement[] = [];
  tables.forEach((t) => {
    const put = (x: number, z: number, yaw: number, n: number) =>
      chairs.push({
        id: `${t.id}-chair-${n}`,
        x: t.x + x * Math.cos(t.yaw) + z * Math.sin(t.yaw),
        z: t.z - x * Math.sin(t.yaw) + z * Math.cos(t.yaw),
        yaw: yaw + t.yaw,
      });
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        put(
          side * 0.68,
          end * 0.49,
          side < 0 ? Math.PI / 2 : -Math.PI / 2,
          chairs.length,
        );
    put(0, -1.31, 0, 4);
    put(0, 1.31, Math.PI, 5);
  });
  return { tables, chairs };
};
