import type {
  NeighborhoodBuilding,
  NeighborhoodData,
} from "./neighborhoodData.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import {
  KATHARINEN_BUILDING_ID,
  katharinenContextWalls,
} from "./katharinenLayout.ts";
import {
  katharinenAttachedContextWalls,
  type AttachedPanel,
} from "./katharinenAttachedLayout.ts";

const prefix = "DEST_DESTLIKA0000SG2";
const registrations = [
  { id: "W", paired: [90], outer: [], back: [], duplicates: [], blue: [] },
  {
    id: "R",
    paired: [],
    outer: [1134],
    back: [126],
    duplicates: [1152],
    blue: [630, 576, 198, 216],
  },
  {
    id: "S",
    paired: [],
    outer: [252],
    back: [432],
    duplicates: [288],
    blue: [],
  },
  { id: "T", paired: [], outer: [36], back: [180], duplicates: [54], blue: [] },
  {
    id: "U",
    paired: [],
    outer: [414],
    back: [306],
    duplicates: [450],
    blue: [468, 486],
  },
  {
    id: "V",
    paired: [],
    outer: [738],
    back: [198],
    duplicates: [756],
    blue: [342, 270],
  },
] as const;
export const KATHARINEN_REAR_BUILDINGS = registrations.map((r) =>
  r.id === "W" ? KATHARINEN_BUILDING_ID : prefix + r.id,
);
export const katharinenRearOwnedFaces = registrations.flatMap((r) =>
  [...r.paired, ...r.outer, ...r.back, ...r.duplicates, ...r.blue].map(
    (o) => `${prefix + r.id}:${o / 18}`,
  ),
);

export type RearPanel = AttachedPanel & {
  profile: "paired" | "connector" | "outer" | "back";
};
type Aperture = RearPanel["apertures"][number];
export type Loggia = {
  id: string;
  z: number;
  south: number;
  north: number;
  width: number;
  partial: boolean;
  row: number;
  floor: number;
  height: number;
};

const atZ = (p: RearPanel, z: number) => (z - p.origin.z) / p.tangent.z;
const intersects = (p: RearPanel, o: Aperture) =>
  o.x + o.width / 2 > p.bounds.left + 1e-6 &&
  o.x - o.width / 2 < p.bounds.right - 1e-6 &&
  o.y + o.height / 2 > p.bounds.bottom + 1e-6 &&
  o.y - o.height / 2 < p.bounds.top - 1e-6;
const sourcePanel = (b: NeighborhoodBuilding, o: number) => {
  const v = (i: number) =>
    b.walls.slice(o + i * 3, o + i * 3 + 3) as [number, number, number];
  return facadePanel({
    sourceWallIndex: o / 18,
    sourceTriangleOffsets: [o, o + 9],
    points: [v(0), v(1), v(2), v(4)],
  });
};

/** Park panoramas show broad recessed loggias. Each spans two ordinary east
 * window positions; this is a rear-specific schedule, not mirrored east cages. */
export const katharinenRearLoggias = (): Loggia[] => {
  const result: Loggia[] = [];
  for (const [section, south, north, bays] of [
    ["main", -118.988, -230.013, 18],
    ["north", -243.426, -264.277, 3.5],
  ] as const) {
    const pitch = (south - north) / bays;
    for (let bay = 0; bay < Math.ceil(bays); bay++)
      for (let row = 0; row < 10; row++) {
        const start = south - bay * pitch,
          end = Math.max(north, start - pitch),
          partial = end > start - pitch + 0.001;
        result.push({
          id: `${section}:${bay}:${row}`,
          z: (start + end) / 2,
          south: start,
          north: end,
          width: start - end - 0.1,
          partial,
          row,
          floor: 9.06 + row * 2.83,
          height: 2.68,
        });
      }
  }
  return result;
};

export const katharinenRearPanels = (data: NeighborhoodData): RearPanel[] => {
  const panels: RearPanel[] = [],
    units = katharinenRearLoggias();
  for (const reg of registrations) {
    const b = data.buildings.find((b) => b.id === prefix + reg.id)!;
    for (const [profile, offsets] of [
      ["paired", reg.paired],
      ["connector", reg.blue],
      ["outer", reg.outer],
      ["back", reg.back],
    ] as const)
      for (const offset of offsets) {
        const p: RearPanel = {
          ...sourcePanel(b, offset),
          buildingId: b.id,
          profile,
          finish: profile === "connector" ? "blue" : "white",
          apertures: [],
        };
        const push = (o: Aperture) => {
          if (intersects(p, o)) p.apertures.push(o);
        };
        if (profile === "paired") {
          const { left, right, bottom, top } = p.bounds,
            pitch = (right - left - 1.8) / 16;
          for (let bay = 0; bay < 16; bay++) {
            const center = left + 0.9 + (bay + 0.5) * pitch;
            for (let row = 0; row < 10; row++)
              for (const side of [-1, 1])
                push({
                  x: center + side * 0.65,
                  y: bottom + 2.15 + (row * (top - bottom - 3.3)) / 9,
                  width: 1.08,
                  height: 1.48,
                  kind: "window",
                  panes: 1,
                  row,
                  column: bay * 2 + (side + 1) / 2,
                });
            for (const side of [-1, 1])
              push({
                x: center + side * 0.5,
                y: bottom + 0.37,
                width: 0.34,
                height: 0.2,
                kind: "vent",
                panes: 1,
                row: -1,
                column: bay * 2 + (side + 1) / 2,
              });
          }
        } else if (profile === "connector") {
          const south = reg.id === "R" ? -105.877 : -230.28,
            north = reg.id === "R" ? -118.845 : -243.263;
          for (let column = 0; column < 4; column++) {
            const x = atZ(p, south + ((north - south) * (column + 0.5)) / 4);
            for (let row = 0; row < 9; row++)
              push({
                x,
                y: 14.9 + row * 2.98,
                width: 2.38,
                height: 1.28,
                kind: "window",
                panes: 3,
                row,
                column,
              });
            push({
              x,
              y: p.bounds.top - 0.69,
              width: 1.95,
              height: 0.22,
              kind: "vent",
              panes: 1,
              row: 9,
              column,
            });
          }
          const z = reg.id === "R" ? -112.57 : -237.02;
          push({
            x: atZ(p, z),
            y: 11.3,
            width: 4.4 / Math.abs(p.tangent.z),
            height: 3.9,
            kind: "portal",
            panes: 0,
            row: 0,
            column: -1,
          });
        } else
          for (const [column, unit] of units.entries()) {
            const center = atZ(p, unit.z);
            if (profile === "outer")
              push({
                x: center,
                y: unit.floor + 0.15 + unit.height / 2,
                width: unit.width,
                height: unit.height,
                kind: "window",
                panes: 0,
                row: unit.row,
                column,
              });
            else {
              const openings = unit.partial
                ? [[0, 1.3, 1.4, 1.42]]
                : [
                    [-2.05, 1.1, 1.4, 1.42],
                    [-0.78, 0.86, 2.18, 1.12],
                    [1.12, 2.2, 1.4, 1.42],
                  ];
              openings.forEach(([u, width, height, y], slot) =>
                push({
                  x: center + u,
                  y: unit.floor + y,
                  width,
                  height,
                  kind: slot === 1 ? "door" : "window",
                  panes: slot === 1 ? 1 : width > 1.5 ? 3 : 2,
                  row: unit.row,
                  column: column * 3 + slot,
                }),
              );
            }
          }
        panels.push(p);
      }
  }
  // Openings can cross original source seams. Cut each intersected skin, but
  // mount its frame, glazing or balcony furnishings only once.
  const owners = new Map<string, { o: Aperture; overlap: number }[]>();
  for (const p of panels)
    for (const o of p.apertures) {
      const key = `${p.profile}:${p.profile === "connector" ? (p.buildingId.endsWith("R") ? "south" : "north") : ""}:${o.kind}:${o.row}:${o.column}`;
      const group = owners.get(key) ?? [];
      group.push({
        o,
        overlap:
          Math.min(p.bounds.right, o.x + o.width / 2) -
          Math.max(p.bounds.left, o.x - o.width / 2),
      });
      owners.set(key, group);
    }
  for (const group of owners.values()) {
    group.sort((a, b) => b.overlap - a.overlap);
    group.forEach(({ o }, i) => {
      o.display = i === 0;
    });
  }
  return panels;
};

/** Union all masks in ORIGINAL source-index space. Existing east mask functions
 * are evaluated on index labels, so combining them never renumbers triangles. */
export const katharinenAllContextWalls = (
  building: NeighborhoodBuilding,
  data: NeighborhoodData,
) => {
  const reg = registrations.find((r) => building.id === prefix + r.id);
  if (!reg) return building.walls;
  const labels = Array.from({ length: building.walls.length }, (_, i) => i),
    labelled = { ...building, walls: labels };
  const east = new Set(
    reg.id === "W"
      ? katharinenContextWalls(labelled, data)
      : katharinenAttachedContextWalls(labelled),
  );
  const rear = new Set<number>(
    [
      ...reg.paired,
      ...reg.outer,
      ...reg.back,
      ...reg.duplicates,
      ...reg.blue,
    ].flatMap((o) => [o, o + 9]),
  );
  return building.walls.filter(
    (_, i) => east.has(i) && !rear.has(Math.floor(i / 9) * 9),
  );
};
