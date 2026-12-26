import { SCHOOL_CHAIR } from "./schoolChairLayout.ts";
import { CLASSROOM_CLAWD } from "./classroomClawdLayout.ts";
import { CLASSROOM_CAPE_STUDENT } from "./classroomCapeStudentLayout.ts";
import { Vector3 } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { courtyardPanels, facadePanel } from "./schoolCourtyardLayout.ts";
import { schoolWindowJoinery } from "./schoolWindowLayout.ts";
import { SCHOOL_BUILDING_ID, SCHOOL_CLERESTORIES } from "./schoolRoofLayout.ts";
import { clerestoryFrame } from "./schoolClerestoryLayout.ts";
import type { FacadeBox } from "./sceneTypes.ts";

/** Video-based reconstruction, not a measured floor plan. User fixes cardinal
 * orientation and marked bay. Later user correction: 4th/rooftop level.
 * Vertical geometry remains source-registered; storey datums are not reconciled. */
export const CLASSROOM = {
  floor: "4. OG · Dachgeschoss",
  southWall: 77,
  northWall: 14,
  roofStep: 94,
  inset: 0.18,
  northInset: 0.18,
  ceilingInset: 0.14,
  desktopTop: 0.764,
  partition: 0.08,
  colors: {
    wall: "#e8e4ce",
    ceiling: "#ecece2",
    floor: "#b59a68",
    skirting: "#8e8874",
    blue: "#333a87",
    wood: "#bf915b",
    desktop: "#e6e3c9",
    metal: "#919a96",
    board: "#225f49",
  },
} as const;

/** Plywood chair geometry uses these same offsets; pullback is tested separately. */
export const CLASSROOM_CHAIR = {
  seatOffset: 0.35,
  teacherSeatOffset: 0.33,
  seatDepth: SCHOOL_CHAIR.seatDepth,
  width: SCHOOL_CHAIR.width,
  backReach: 0.24,
  pullback: 0.25,
} as const;

/** Generic classic mechanical brailler, blue finish requested by the user. */
export const CLASSROOM_BRAILLER = {
  x: 0,
  z: 0,
  width: 0.48,
  depth: 0.38,
  bodyBlue: "#286fa8",
  keyPositions: [-0.125, -0.087, -0.049, 0.049, 0.087, 0.125],
} as const;

export const classroomRegistration = (data: NeighborhoodData) => {
  const facade = courtyardPanels(data.schoolCourtyardFacades, data).find(
    (p) => p.source.sourceWallIndex === CLASSROOM.southWall,
  )!;
  if (!facade) throw new Error("Classroom south source wall 77 missing");
  const east = facade.tangent.clone(),
    south = facade.normal.clone();
  const span = facade.bounds.right - facade.bounds.left;
  // Eastern two bays of western half of middle block: user-marked roof region.
  const westU = facade.bounds.left + span / 2 + CLASSROOM.partition;
  const eastU = facade.bounds.right - CLASSROOM.partition;
  const width = eastU - westU;
  const step = data.schoolRoofStepFacades.find(
    (s) => s.sourceWallIndex === CLASSROOM.roofStep,
  )!;
  const southWest = facade.origin
    .clone()
    .addScaledVector(east, westU)
    .addScaledVector(south, -CLASSROOM.inset);
  // User confirms the room continues north of the clerestory under the low roof.
  // Fit the interpreted north partition INSIDE retained courtyard wall 14.
  const northFacade = facadePanel(
    data.schoolCourtyardFacades.find(
      (p) => p.sourceWallIndex === CLASSROOM.northWall,
    )!,
  );
  const stepPanel = facadePanel(step);
  const bandSouth = stepPanel.normal;
  const depth =
    (southWest.clone().sub(northFacade.origin).dot(northFacade.normal) +
      CLASSROOM.northInset) /
    south.dot(northFacade.normal);
  const origin = southWest.clone().addScaledVector(south, -depth);
  const bayDepth =
    stepPanel.origin.clone().sub(origin).dot(bandSouth) / south.dot(bandSouth);
  const baySkew = -east.dot(bandSouth) / south.dot(bandSouth);
  const upper = facade.openings
    .filter((o) => o.y > facade.bounds.bottom + 6)
    .filter((o) => o.x > westU && o.x < eastU)
    .sort((a, b) => a.x - b.x);
  // Existing three-row facade uses 3.06 m first-to-second floor pitch.
  const lower = facade.openings.find((o) => o.y < facade.bounds.bottom + 2)!;
  const upperSill = upper[0].y - upper[0].height / 2;
  const floor = upperSill - (lower.y - lower.height / 2 - facade.bounds.bottom);
  origin.y = floor;
  // Separate undersides follow the retained low/high roof planes, including skew.
  const roofs = data.buildings.find((b) => b.id === SCHOOL_BUILDING_ID)!.roofs;
  const roofPlane = (z: number) => {
    const point = origin
      .clone()
      .addScaledVector(east, width / 2)
      .addScaledVector(south, z);
    const hits: { y: number; a: number; b: number; c: number }[] = [];
    for (let i = 0; i < roofs.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = roofs.slice(i, i + 9);
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (Math.abs(det) < 1e-8) continue;
      const u = ((point.x - ax) * (cz - az) - (point.z - az) * (cx - ax)) / det;
      const v = ((bx - ax) * (point.z - az) - (bz - az) * (point.x - ax)) / det;
      const y = ay + u * (by - ay) + v * (cy - ay);
      if (u < -1e-8 || v < -1e-8 || u + v > 1 + 1e-8 || y < floor + 0.5)
        continue;
      const n = new Vector3(bx - ax, by - ay, bz - az).cross(
        new Vector3(cx - ax, cy - ay, cz - az),
      );
      hits.push({
        y,
        a: -n.dot(east) / n.y,
        b: -n.dot(south) / n.y,
        c:
          -n.dot(origin.clone().sub(new Vector3(ax, ay, az))) / n.y -
          CLASSROOM.ceilingInset,
      });
    }
    if (!hits.length)
      throw new Error("Classroom ceiling has no retained roof above it");
    return hits.sort((a, b) => a.y - b.y)[0];
  };
  const lowCeiling = roofPlane(bayDepth / 2),
    highCeiling = roofPlane((bayDepth + depth) / 2);
  const ceilingNorth = lowCeiling.c + (lowCeiling.a * width) / 2;
  const ceilingHigh =
    highCeiling.c +
    (highCeiling.a * width) / 2 +
    highCeiling.b * (bayDepth + (baySkew * width) / 2);
  const ceilingSouth =
    highCeiling.c + (highCeiling.a * width) / 2 + highCeiling.b * depth;
  return {
    origin,
    east,
    south,
    width,
    depth,
    floor,
    ceilingNorth,
    ceilingHigh,
    ceilingSouth,
    lowCeiling,
    highCeiling,
    bayDepth,
    baySkew,
    northFacade,
    westU,
    southFacade: facade,
    northGlassBottom: SCHOOL_CLERESTORIES[1].from[1] - floor,
    windows: upper.map((o) => ({
      x: o.x - westU,
      bottom: o.y - o.height / 2 - floor,
      width: o.width,
      height: o.height,
      panes: 4,
    })),
    sourceWallIndex: facade.source.sourceWallIndex,
    roofStepIndex: step.sourceWallIndex,
  };
};
export type ClassroomRegistration = ReturnType<typeof classroomRegistration>;
export type ClassroomView =
  | "east"
  | "west"
  | "windows"
  | "map"
  | "washbasin"
  | "clawd"
  | "cape-student";
export const classroomWorldPoint = (
  r: ClassroomRegistration,
  p: readonly number[],
) =>
  r.origin
    .clone()
    .addScaledVector(r.east, p[0])
    .add(new Vector3(0, p[1], 0))
    .addScaledVector(r.south, p[2]);
export const classroomBayAt = (r: ClassroomRegistration, x = r.width / 2) =>
  r.bayDepth + r.baySkew * x;
export const classroomCeilingAt = (
  r: ClassroomRegistration,
  z: number,
  x = r.width / 2,
) => {
  const p = z < classroomBayAt(r, x) ? r.lowCeiling : r.highCeiling;
  return p.c + p.a * x + p.b * z;
};
/** Preserve the south-registered board/teacher relationship as the north origin moves. */
export const classroomBoardZ = (r: ClassroomRegistration) =>
  r.depth - 3.179083351060515;
/** Both actual ceiling surfaces; the vertical step is existing clerestory glazing. */
export const classroomCeilingQuads = (r: ClassroomRegistration) =>
  (["low", "high"] as const).map((kind) => {
    const p = kind === "low" ? r.lowCeiling : r.highCeiling;
    const coordinates =
      kind === "low"
        ? [
            [0, 0],
            [r.width, 0],
            [r.width, classroomBayAt(r, r.width)],
            [0, classroomBayAt(r, 0)],
          ]
        : [
            [0, classroomBayAt(r, 0)],
            [r.width, classroomBayAt(r, r.width)],
            [r.width, r.depth],
            [0, r.depth],
          ];
    return {
      kind,
      vertices: coordinates.map(([x, z]) => [x, p.c + p.a * x + p.b * z, z]),
    };
  });

export const classroomDoors = (r: ClassroomRegistration) => [
  {
    id: "west-chalkboard-door",
    wall: "west" as const,
    center: r.depth - 0.64,
    width: 0.9,
    height: 2.1,
    evidence: "User: left when facing west; weather clip 0–20s",
  },
  {
    id: "east-staircase-door",
    wall: "east" as const,
    center: classroomBayAt(r, r.width) / 2,
    width: 0.94,
    height: 2.1,
    evidence: "User-confirmed lower-ceiling north bay; WA0017 0s / WA0011 4s",
  },
];
/** Handing as seen from inside: the west door's hinges are screen-left (+Z). */
export const classroomDoorHardware = (
  r: ClassroomRegistration,
  wall: "west" | "east",
) => {
  const door = classroomDoors(r).find((d) => d.wall === wall)!;
  return {
    handleZ: door.center - (wall === "west" ? 0.32 : 0.34),
    hingeZ: door.center + door.width * 0.46,
  };
};

/** Nonuniform 2016 arrangement, updated by the user's annotated plan.
 * Seven west-facing pupil tables, two window stations, teacher and north braille desk.
 * Repeated edited footage WA0081 is corroboration, not another set of furniture. */
export const classroomDesks = (r: ClassroomRegistration) => {
  const pupil = [
    ["P1", 2.12, 2.3],
    ["P2", 2.12, 3.99],
    ["P3", 3.62, 3.99],
    ["P4", 3.62, 5.1],
    ["P5", 5.12, 3.99],
    ["P6", 5.12, 5.1],
    ["P7", 2.12, 5.1],
  ] as const;
  const desks = [
    ...pupil.map(([id, x, z]) => ({
      id,
      x,
      z,
      width: 1.04,
      depth: 0.68,
      yaw: 0,
      kind: "pupil" as const,
      lamp: id === "P1",
    })),
    {
      id: "W1",
      x: 2.05,
      z: r.depth - 0.48,
      width: 1.22,
      depth: 0.67,
      yaw: -Math.PI / 2,
      kind: "equipment" as const,
      lamp: true,
    },
    {
      id: "W2",
      x: 5.68,
      z: r.depth - 0.48,
      width: 1.22,
      depth: 0.67,
      yaw: -Math.PI / 2,
      kind: "equipment" as const,
      lamp: true,
    },
    {
      id: "T1",
      x: 1.35,
      z: classroomBoardZ(r) + 0.42,
      width: 2.0,
      depth: 0.6,
      yaw: Math.PI,
      kind: "teacher" as const,
      lamp: false,
    },
    {
      id: "B1",
      x: 3.5,
      z: 1.67,
      width: 1.8,
      depth: 0.68,
      yaw: Math.PI / 2,
      kind: "braille" as const,
      lamp: false,
    },
  ];
  const offsets: Record<string, number> = {
    P1: -3.6,
    P2: -4.2,
    P3: 4.5,
    P4: -3.2,
    P5: 3.8,
    P6: -4.8,
    P7: 3.4,
    T1: -3.0,
    B1: 4.1,
  };
  return desks.map((desk) => ({
    ...desk,
    yaw: desk.yaw + ((offsets[desk.id] ?? 0) * Math.PI) / 180,
  }));
};

/** South joinery is the exact exterior factory, including source opening indices
 * and glass recess. Only its coordinate frame changes for interior inspection. */
export const classroomSouthJoinery = (r: ClassroomRegistration) => {
  const result = {
    frames: [] as FacadeBox[],
    glass: [] as FacadeBox[],
    details: [] as FacadeBox[],
  };
  const p = r.southFacade;
  for (const [index, o] of p.openings.entries()) {
    if (
      !r.windows.some(
        (w) =>
          Math.abs(w.x + r.westU - o.x) < 1e-8 &&
          Math.abs(w.bottom + r.floor - (o.y - o.height / 2)) < 1e-8,
      )
    )
      continue;
    const parts = schoolWindowJoinery(o, index, p.source.sourceWallIndex);
    for (const key of ["frames", "glass", "details"] as const)
      for (const box of parts[key]) {
        const world = p.origin
          .clone()
          .addScaledVector(p.tangent, box.position[0])
          .add(new Vector3(0, box.position[1], 0))
          .addScaledVector(p.normal, box.position[2]);
        const delta = world.sub(r.origin);
        result[key].push({
          ...box,
          position: [delta.dot(r.east), delta.y, delta.dot(r.south)],
        });
      }
  }
  return result;
};
export const classroomClerestoryClip = (
  r: ClassroomRegistration,
): [number, number] => {
  const b = clerestoryFrame(SCHOOL_CLERESTORIES[1]);
  const left = r.origin.clone().sub(b.center).dot(b.axis);
  return [left, left + r.width * r.east.dot(b.axis)];
};
export const classroomSink = () => ({
  x: 0.28,
  z: 1.3,
  width: 0.48,
  depth: 0.6,
  rimHeight: 0.84,
  mirrorBottom: 1.13,
  mirrorHeight: 0.66,
  mirrorWidth: 0.54,
  wall: "west" as const,
  localX: 0.28,
  localZ: 1.3,
  groupX: 0,
  yaw: 0,
});
/** User-requested addition, centered over the existing west-wall basin mirror. */
export const classroomWallClock = () => {
  const sink = classroomSink();
  return {
    center: [
      0.043,
      sink.mirrorBottom + sink.mirrorHeight + 0.32,
      sink.z,
    ] as const,
    diameter: 0.34,
    yaw: Math.PI / 2,
  };
};
/** Old basin position, leaving the electrical plates between basin and chalkboard clear. */
export const CLASSROOM_TOOL_BOARD = {
  x: 0.04,
  z: 0.56,
  centerY: 1.58,
  width: 0.88,
  height: 1.75,
} as const;
/** @internal Test/build inspection API; retained outside the render graph. */
export const classroomDeskFootprint = (
  d: ReturnType<typeof classroomDesks>[number],
) => ({
  id: d.id,
  x: d.x,
  z: d.z,
  w: Math.abs(Math.cos(d.yaw)) * d.depth + Math.abs(Math.sin(d.yaw)) * d.width,
  h: Math.abs(Math.cos(d.yaw)) * d.width + Math.abs(Math.sin(d.yaw)) * d.depth,
});
export const classroomStorage = (r: ClassroomRegistration) => ({
  x: r.width - 0.34,
  z: classroomBayAt(r, r.width) + 0.16,
  width: r.depth - 0.34 - classroomBayAt(r, r.width) - 0.16,
  depth: 0.54,
  height: 2.18,
  modules: ["open-shelves", "glazed-tray-cabinet", "solid-cupboard"] as const,
});
export const classroomCameras = (
  r: ClassroomRegistration,
  view: ClassroomView,
) => {
  const w = r.width,
    d = r.depth;
  if (view === "clawd" || view === "cape-student") {
    const desk = classroomDesks(r).find(
      (p) =>
        p.id ===
        (view === "clawd"
          ? CLASSROOM_CLAWD.deskId
          : CLASSROOM_CAPE_STUDENT.deskId),
    )!;
    const point = (x: number, y: number, z: number) => [
      desk.x + Math.cos(desk.yaw) * x + Math.sin(desk.yaw) * z,
      y,
      desk.z - Math.sin(desk.yaw) * x + Math.cos(desk.yaw) * z,
    ];
    return {
      eye: point(-1.2, 1.3, view === "clawd" ? -1.1 : 1.05),
      target: point(0.5, view === "clawd" ? 0.7 : 0.83, 0),
      fov: 50,
    };
  }
  if (view === "washbasin")
    return { eye: [2.45, 1.55, 2.0], target: [0.16, 1.36, 1.1], fov: 56 };
  return view === "map"
    ? { eye: [w / 2, 11.9, d / 2], target: [w / 2, 0, d / 2], fov: 43 }
    : view === "west"
      ? {
          eye: [w - 0.78, 1.52, d * 0.48],
          target: [0.05, 1.48, d * 0.48],
          fov: 58,
        }
      : view === "windows"
        ? { eye: [1.05, 1.65, 0.55], target: [w * 0.58, 1.4, d - 0.1], fov: 78 }
        : {
            eye: [1.05, 1.36, d * 0.46],
            target: [w - 0.1, 1.65, d * 0.53],
            fov: 48,
          };
};
