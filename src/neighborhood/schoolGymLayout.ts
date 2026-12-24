import { Vector3 } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { eastEntrance, eastPanels } from "./schoolEastLayout.ts";
import { SCHOOL_HALL_ROOFS } from "./schoolRoofLayout.ts";

/** 2016 footage reconstruction. Fixture dimensions/offsets are visual estimates,
 * not a survey or a structure-from-motion solution. The shell is registered to
 * the retained east hall, with the user's corridor on its WEST side. */
export const GYM_INTERIOR = {
  corridorWidth: 2.1,
  wallInset: 0.18,
  endInset: 0.22,
  panelHeight: 2.65,
  ceilingBelowRoof: 0.13,
  border: 0.82,
  westLadderFraction: 0.5,
  fanFraction: 0.22,
  utilityBayFractions: [0.13, 0.37, 0.63, 0.87],
  colors: {
    floor: "#348c7e",
    border: "#d8aa53",
    wood: "#cfa56f",
    plaster: "#e4dfcd",
    ceiling: "#dedfd8",
    yellow: "#e6ce60",
    white: "#eeeedd",
    steel: "#6e7978",
  },
} as const;

export const gymRegistration = (data: NeighborhoodData) => {
  const facade = eastPanels(data).find((p) => p.source.profile === "gym-hall")!;
  const roof = SCHOOL_HALL_ROOFS[1],
    [a, b, , d] = roof.corners;
  const east = facade.normal.clone(),
    south = facade.tangent.clone().negate();
  const span = new Vector3(b[0] - a[0], 0, b[2] - a[2]).dot(east);
  const run = new Vector3(d[0] - a[0], 0, d[2] - a[2]).dot(south);
  const westOffset = GYM_INTERIOR.corridorWidth + GYM_INTERIOR.wallInset;
  const width = span - westOffset - GYM_INTERIOR.wallInset;
  const length = run - 2 * GYM_INTERIOR.endInset;
  const floor = eastEntrance(facade, data).floor;
  const origin = new Vector3(a[0], floor, a[2])
    .addScaledVector(east, westOffset)
    .addScaledVector(south, GYM_INTERIOR.endInset);
  const ceilingWest =
    a[1] +
    ((b[1] - a[1]) * westOffset) / span -
    floor -
    GYM_INTERIOR.ceilingBelowRoof;
  const ceilingEast = b[1] - floor - GYM_INTERIOR.ceilingBelowRoof;
  return {
    origin,
    east,
    south,
    width,
    length,
    floor,
    ceilingWest,
    ceilingEast,
    entranceHeight: eastEntrance(facade,data).height,
    windowBottom: facade.bounds.bottom + 4.22 - floor,
    windowHeight: 3.95,
    windowPitch: (facade.bounds.right - facade.bounds.left) / 10,
  };
};
export type GymRegistration = ReturnType<typeof gymRegistration>;

export const gymFloorMarkings = (r: GymRegistration) => {
  const { width: w, length: l } = r,
    margin = GYM_INTERIOR.border;
  const lines: {
    x: number;
    z: number;
    width: number;
    depth: number;
    color: string;
  }[] = [];
  const line = (
    x: number,
    z: number,
    width: number,
    depth: number,
    color: string,
  ) => lines.push({ x, z, width, depth, color });
  for (const x of [margin, w - margin])
    line(x, l / 2, 0.035, l - 2 * margin, GYM_INTERIOR.colors.white);
  for (const z of [margin, l / 2, l - margin])
    line(w / 2, z, w - 2 * margin, 0.035, GYM_INTERIOR.colors.white);
  for (const z of [4.1, l - 4.1]) {
    const end = z < l / 2 ? margin : l - margin;
    for (const x of [w / 2 - 1.8, w / 2 + 1.8])
      line(
        x,
        (end + z) / 2,
        0.035,
        Math.abs(z - end),
        GYM_INTERIOR.colors.yellow,
      );
    line(w / 2, z, 3.6, 0.035, GYM_INTERIOR.colors.yellow);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        line(
          w / 2 + side * 1.92,
          end + ((z - end) * (i + 1)) / 4,
          0.2,
          0.035,
          GYM_INTERIOR.colors.yellow,
        );
  }
  return {
    lines,
    rings: [
      { x: w / 2, z: 4.1, radius: 1.2175 },
      { x: w / 2, z: l - 4.1, radius: 1.2175 },
    ],
  };
};
export const gymWorldPoint = (room: GymRegistration, p: readonly number[]) =>
  room.origin
    .clone()
    .addScaledVector(room.east, p[0])
    .addScaledVector(new Vector3(0, 1, 0), p[1])
    .addScaledVector(room.south, p[2]);
export const gymCeilingAt = (room: GymRegistration, x: number) =>
  room.ceilingWest + ((room.ceilingEast - room.ceilingWest) * x) / room.width;

/** Wall coordinates run west->east on end walls, north->south on long walls. */
export const gymDoors = (room: GymRegistration) =>
  [
    {
      id: "north-pair",
      wall: "north",
      center: room.width * 0.3,
      width: 1.8,
      height: 2.36,
      kind: "closed timber double door",
      evidence: "083606 0.260s; 083750 reverse view",
    },
    {
      id: "west-corridor",
      wall: "west",
      center: 1.18,
      width: 1.02,
      height: 2.32,
      kind: "flush corridor door",
      evidence: "083606 0.260s; cardinal registration inferred",
    },
    {
      id: "east-exit",
      wall: "east",
      center: room.length / 2,
      width: 2.48,
      height: room.entranceHeight,
      kind: "timber inner leaves at existing exterior entry",
      evidence:
        "083750 1.130s; exit sign and flush leaves; exact vestibule depth unobserved",
    },
    {
      id: "south-store",
      wall: "south",
      center: room.width * 0.77,
      width: 2.28,
      height: 2.48,
      kind: "open equipment recess",
      evidence: "083750 1.130s; 091325 0.313s; 093925 2.000s",
    },
  ] as const;

export const gymCameras = (
  room: GymRegistration,
  view: "north" | "south" | "wall" | "map",
) => {
  const { width: w, length: l } = room;
  if (view === "map")
    return { eye: [w + 10, 23, l + 11], target: [w / 2, 0.8, l / 2], fov: 43 };
  if (view === "wall")
    return {
      eye: [w - 1.1, 2.1, l * 0.42],
      target: [0.1, 3.0, l * 0.52],
      fov: 72,
    };
  if (view === "south")
    return {
      eye: [w * 0.44, 1.65, 1.0],
      target: [w * 0.53, 2.5, l - 0.1],
      fov: 70,
    };
  return {
    eye: [w * 0.52, 1.65, l - 1.0],
    target: [w * 0.5, 2.5, 0.1],
    fov: 70,
  };
};
