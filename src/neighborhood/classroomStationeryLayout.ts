import type { classroomDesks } from "./classroomLayout";
import { CLASSROOM_POV, CLASSROOM_HAND_RESTS } from "./classroomPovLayout.ts";
import { CLASSROOM_CLAWD, CLAWD_HAND_RESTS } from "./classroomClawdLayout.ts";
import {
  CLASSROOM_CAPE_STUDENT,
  CAPE_STUDENT_HAND_RESTS,
} from "./classroomCapeStudentLayout.ts";
type Desk = Pick<
  ReturnType<typeof classroomDesks>[number],
  "id" | "kind" | "depth" | "width" | "lamp"
>;
type Kind = "folder" | "pad" | "case" | "pen" | "pencil" | "register";
export type StationeryItem = {
  kind: Kind;
  x: number;
  z: number;
  yaw: number;
  color: string;
  length: number;
  width: number;
  height: number;
};
const palette = [
  "#228a53",
  "#b54243",
  "#29598e",
  "#d6a53f",
  "#7959a2",
  "#348b97",
];
/** Counter-addressed seed: changing desk iteration order never reshuffles another pupil. */
const random = (id: string, slot: number) => {
  let h = 0x5ca001 + slot;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const classroomStationery = (desk: Desk): StationeryItem[] => {
  if (desk.kind === "equipment") return [];
  const r = (slot: number) => random(desk.id, slot);
  const tilt = (slot: number, min: number, max: number) =>
    ((r(slot) < 0.5 ? -1 : 1) * (min + (max - min) * r(slot + 37)) * Math.PI) /
    180;
  const color = (slot: number) => palette[Math.floor(r(slot) * palette.length)];
  const item = (
    kind: Kind,
    x: number,
    z: number,
    yaw: number,
    c: string,
  ): StationeryItem => {
    const sizes = {
      folder: [0.315, 0.235, 0.004],
      pad: [0.297, 0.21, 0.012],
      case: [0.075, 0.205, 0.037],
      pen: [0.009, 0.15, 0.009],
      pencil: [0.008, 0.175, 0.008],
      register: [0.304, 0.215, 0.026],
    };
    const [length, width, height] = sizes[kind];
    return { kind, x, z, yaw, color: c, length, width, height };
  };
  let items: StationeryItem[];
  if (desk.kind === "teacher")
    items = [
      item("register", -0.025, -0.12, tilt(1, 12, 18), "#204c8c"),
      item("pen", 0.16, 0.2, tilt(2, 20, 35), "#293e79"),
      item("pencil", -0.12, 0.31, tilt(3, 18, 30), "#c09a47"),
    ];
  else if (desk.kind === "braille")
    items = [
      item("folder", -0.02, 0.54, tilt(1, 12, 20), color(4)),
      item("case", 0.09, -0.62, tilt(3, 12, 18), color(5)),
      item("pencil", 0.2, 0.68, tilt(2, 20, 35), "#c99e4a"),
    ];
  else
    items = [
      item(
        "folder",
        -0.1,
        desk.lamp ? -0.08 : -0.23,
        tilt(1, 12, 20),
        color(4),
      ),
      item("pad", 0.025, desk.lamp ? 0.23 : 0.12, tilt(2, 14, 22), color(8)),
      item("case", 0.25, -0.02, tilt(3, 12, 18), color(5)),
      item("pen", 0.25, -0.37, tilt(9, 20, 35), color(11)),
      item("pencil", -0.255, 0.29, tilt(12, 20, 32), "#cfad50"),
    ];
  // Deterministic rejection packing: preserve each item's angle/colour while
  // resolving edge overhangs, lamp/brailler space and coplanar intersections.
  if (desk.id === CLASSROOM_POV.deskId)
    items = items.map((p) =>
      p.kind === "folder"
        ? { ...p, x: -0.16, z: -0.25 }
        : p.kind === "pad"
          ? { ...p, x: -0.15, z: 0.22 }
          : p,
    );
  type Footprint = Pick<StationeryItem, "x" | "z" | "yaw" | "length" | "width">;
  const corners = (p: Footprint) =>
    [-1, 1].flatMap((a) =>
      [-1, 1].map((b) => {
        const x = (a * (p.length + 0.006)) / 2,
          z = (b * (p.width + 0.014)) / 2;
        return [
          p.x + x * Math.cos(p.yaw) + z * Math.sin(p.yaw),
          p.z - x * Math.sin(p.yaw) + z * Math.cos(p.yaw),
        ];
      }),
    );
  const apart = (a: Footprint, b: Footprint) =>
    [a.yaw, b.yaw].some((t) =>
      [
        [Math.cos(t), -Math.sin(t)],
        [Math.sin(t), Math.cos(t)],
      ].some(([x, z]) => {
        const u = corners(a).map((p) => p[0] * x + p[1] * z),
          v = corners(b).map((p) => p[0] * x + p[1] * z);
        return (
          Math.max(...u) < Math.min(...v) || Math.max(...v) < Math.min(...u)
        );
      }),
    );
  const occupied: Footprint[] = [];
  if (desk.id === CLASSROOM_POV.deskId) occupied.push(...CLASSROOM_HAND_RESTS);
  if (desk.id === CLASSROOM_CLAWD.deskId) occupied.push(...CLAWD_HAND_RESTS);
  if (desk.id === CLASSROOM_CAPE_STUDENT.deskId)
    occupied.push(...CAPE_STUDENT_HAND_RESTS);
  if (desk.lamp)
    occupied.push({ x: 0.1, z: -0.32, yaw: 0, length: 0.26, width: 0.23 });
  if (desk.kind === "braille")
    occupied.push({ x: 0, z: 0, yaw: 0, length: desk.depth, width: 0.6 });
  return items.map((p, i) => {
    for (let attempt = 0; attempt < 400; attempt++) {
      const slot = 1000 + i * 1000 + attempt * 2;
      const q =
        attempt === 0
          ? p
          : {
              ...p,
              x:
                attempt < 35
                  ? p.x + (r(slot) - 0.5) * 0.09
                  : (r(slot) - 0.5) * (desk.depth - 0.1),
              z:
                attempt < 35
                  ? p.z + (r(slot + 1) - 0.5) * 0.09
                  : (r(slot + 1) - 0.5) * (desk.width - 0.1),
            };
      const points = corners(q);
      if (
        points.every(
          ([x, z]) =>
            Math.abs(x) < desk.depth / 2 - 0.008 &&
            Math.abs(z) < desk.width / 2 - 0.008,
        ) &&
        occupied.every((o) => apart(q, o))
      ) {
        occupied.push(q);
        return q;
      }
    }
    throw new Error(`Could not place ${desk.id}/${p.kind} without clipping`);
  });
};
