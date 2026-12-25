import type { FacadePanel } from "./facadeTypes.ts";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ExtrudeGeometry, Path } from "three";
import { facadeOutlineShape, facadeWallGeometry } from "./facadeGeometry.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import type {
  NeighborhoodBuilding,
  NeighborhoodData,
} from "./neighborhoodData.ts";

type AttachedOpening = {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: "window" | "screen" | "portal" | "door" | "vent";
  panes: number;
  row: number;
  column: number;
  display?: boolean;
};
export type AttachedPanel = FacadePanel & {
  buildingId: string;
  finish: "white" | "blue" | "porch" | "passage";
  apertures: AttachedOpening[];
};

// Original LoD2 face offsets, never offsets into an already filtered wall array.
// The first 16-pair SG2W facade is deliberately absent from this pass.
const registrations = [
  {
    id: "R",
    white: [18],
    blue: [594, 558, 234, 180],
    porch: [],
    columns: 7,
    start: 0,
    south: -119.097,
    north: -140.716,
  },
  {
    id: "S",
    white: [306, 450, 468, 144, 342, 360],
    blue: [],
    porch: [90, 72, 108],
    columns: 10,
    start: 7,
    south: -140.716,
    north: -171.815,
  },
  {
    id: "T",
    white: [108, 198, 216, 522, 126],
    blue: [],
    porch: [486, 450, 468],
    columns: 10,
    start: 17,
    south: -171.815,
    north: -202.055,
  },
  {
    id: "U",
    white: [198],
    blue: [540, 522],
    porch: [],
    columns: 9,
    start: 27,
    south: -202.055,
    north: -230.525,
  },
  {
    id: "V",
    white: [126],
    blue: [306, 252],
    porch: [],
    columns: 7,
    start: 36,
    south: -243.539,
    north: -264.569,
  },
] as const;
// Duplicate internal part boundaries inside the two observed entrance passages.
// Cut only the opening cross-section, retaining all original surface outside it.
const passageFaces = {
  R: [198, 270, 306, 432, 540, 576, 648, 756, 774, 828, 954, 972, 990, 1008],
  U: [324, 342, 360, 486, 504, 558, 738, 792],
  V: [288, 324, 342, 396, 450, 558, 576, 594],
} as const;

const sourcePanel = (building: NeighborhoodBuilding, offset: number) => {
  const v = (i: number) =>
    building.walls.slice(offset + i * 3, offset + i * 3 + 3) as [
      number,
      number,
      number,
    ];
  return facadePanel({
    sourceWallIndex: offset / 18,
    sourceTriangleOffsets: [offset, offset + 9],
    points: [v(0), v(1), v(2), v(4)],
  });
};
const localAtZ = (p: FacadePanel, z: number) => (z - p.origin.z) / p.tangent.z;
const intersects = (p: FacadePanel, o: AttachedOpening) => {
  const b = p.bounds;
  return (
    o.x + o.width / 2 > b.left + 1e-6 &&
    o.x - o.width / 2 < b.right - 1e-6 &&
    o.y + o.height / 2 > b.bottom + 1e-6 &&
    o.y - o.height / 2 < b.top - 1e-6
  );
};

/** Surveyed repeat rhythm, fitted to the retained source faces. The northmost
 * seven columns are the portion present in this 500 m scene, not a new end wall. */
export const katharinenAttachedPanels = (
  data: NeighborhoodData,
): AttachedPanel[] => {
  const panels: AttachedPanel[] = [];
  for (const reg of registrations) {
    const building = data.buildings.find(
      (b) => b.id === `DEST_DESTLIKA0000SG2${reg.id}`,
    )!;
    for (const finish of ["white", "blue", "porch"] as const)
      for (const offset of reg[finish]) {
        const p: AttachedPanel = {
          ...sourcePanel(building, offset),
          buildingId: building.id,
          finish,
          apertures: [],
        };
        const { left, right, top } = p.bounds;
        if (finish === "white") {
          for (let column = 0; column < reg.columns; column++)
            for (let row = 0; row < 10; row++) {
              const global = reg.start + column;
              const z =
                reg.south +
                ((reg.north - reg.south) * (column + 0.5)) / reg.columns;
              const screen =
                [2, 5, 8].includes(row) && global % 9 >= 2 && global % 9 <= 6;
              const porchZ =
                reg.id === "S" ? -159.3 : reg.id === "T" ? -187.8 : null;
              if (!row && porchZ !== null && Math.abs(z - porchZ) < 2.9)
                continue;
              const o: AttachedOpening = {
                x: localAtZ(p, z),
                y: 10.5 + row * 2.934,
                width: screen ? 2.91 : 1.55,
                height: screen ? 2.15 : 1.48,
                kind: screen ? "screen" : "window",
                panes: 2,
                row,
                column: global,
              };
              if (intersects(p, o)) p.apertures.push(o);
            }
          if (reg.id === "S" || reg.id === "T") {
            const o: AttachedOpening = {
              x: localAtZ(p, reg.id === "S" ? -159.3 : -187.8),
              y: 10.85,
              width: 2.2,
              height: 2.5,
              kind: "door",
              panes: 2,
              row: 0,
              column: -1,
            };
            if (intersects(p, o)) p.apertures.push(o);
          }
        } else if (finish === "blue") {
          const south = reg.id === "R" ? -106.043 : -230.499,
            north = reg.id === "R" ? -119.097 : -243.539;
          for (let column = 0; column < 4; column++) {
            const x = localAtZ(
              p,
              south + ((north - south) * (column + 0.5)) / 4,
            );
            for (let row = 0; row < 9; row++) {
              const o: AttachedOpening = {
                x,
                y: 14.9 + row * 2.98,
                width: 2.38,
                height: 1.28,
                kind: "window",
                panes: 3,
                row,
                column,
              };
              if (intersects(p, o)) p.apertures.push(o);
            }
            const o: AttachedOpening = {
              x,
              y: top - 0.69,
              width: 1.95,
              height: 0.22,
              kind: "vent",
              panes: 1,
              row: 9,
              column,
            };
            if (intersects(p, o)) p.apertures.push(o);
          }
          // One mouth crosses the middle source strips, rather than duplicating
          // entrances at LoD2 part boundaries.
          const portal: AttachedOpening = {
            x: localAtZ(p, (south + north) / 2),
            y: 10.85,
            width: 4.4,
            height: 4.8,
            kind: "portal",
            panes: 0,
            row: 0,
            column: -1,
          };
          if (intersects(p, portal)) p.apertures.push(portal);
        } else if (p.normal.x > 0.9) {
          p.apertures.push({
            x: (left + right) / 2,
            y: 10.98,
            width: 2.65,
            height: 2.65,
            kind: "portal",
            panes: 0,
            row: 0,
            column: offset,
          });
          for (const sign of [-1, 1])
            p.apertures.push({
              x: (left + right) / 2 + sign * 2.1,
              y: top - 0.68,
              width: 1.24,
              height: 0.38,
              kind: "vent",
              panes: 1,
              row: 0,
              column: sign,
            });
        }
        panels.push(p);
      }
  }
  for (const [suffix, offsets] of Object.entries(passageFaces)) {
    const building = data.buildings.find(
      (b) => b.id === `DEST_DESTLIKA0000SG2${suffix}`,
    )!;
    const z = suffix === "R" ? -112.57 : -237.02,
      front = suffix === "R" ? -45.3 : -48.55;
    for (const offset of offsets) {
      const p: AttachedPanel = {
        ...sourcePanel(building, offset),
        buildingId: building.id,
        finish: "passage",
        apertures: [],
      };
      const acrossZ = Math.abs(p.normal.x) > 0.9;
      const center = acrossZ
        ? localAtZ(p, z)
        : (front - 4.45 - p.origin.x) / p.tangent.x;
      p.apertures.push({
        x: center,
        y: 11.3,
        width: acrossZ
          ? 4.4 / Math.abs(p.tangent.z)
          : 9.1 / Math.abs(p.tangent.x),
        height: 3.9,
        kind: "portal",
        panes: 0,
        row: 0,
        column: -1,
        display: false,
      });
      panels.push(p);
    }
  }
  const units = new Map<
    string,
    { p: AttachedPanel; o: AttachedOpening; score: number }[]
  >();
  for (const p of panels)
    for (const o of p.apertures) {
      if (o.kind === "portal") continue;
      const key =
        p.finish === "blue"
          ? `${p.finish}:${p.buildingId.endsWith("R") ? "south" : "north"}:${o.kind}:${o.row}:${o.column}`
          : `${p.finish}:${o.kind}:${o.row}:${o.column}:${o.kind === "door" || p.finish === "porch" ? p.buildingId : ""}`;
      const score =
        Math.min(p.bounds.right, o.x + o.width / 2) -
        Math.max(p.bounds.left, o.x - o.width / 2);
      const group = units.get(key) ?? [];
      group.push({ p, o, score });
      units.set(key, group);
    }
  for (const group of units.values()) {
    group.sort((a, b) => b.score - a.score);
    group.forEach(({ o }, i) => {
      o.display = i === 0;
    });
  }
  return panels;
};

/** A rectangular partition of the source outline supports apertures crossing
 * source seams (the blue portals), without putting invalid holes on an edge. */
export const attachedWallGeometry = (p: AttachedPanel) => {
  const b = p.bounds;
  const xs = [
    ...new Set([
      b.left,
      b.right,
      ...p.apertures.flatMap((o) => [
        Math.max(b.left, o.x - o.width / 2),
        Math.min(b.right, o.x + o.width / 2),
      ]),
    ]),
  ].sort((a, c) => a - c);
  const ys = [
    ...new Set([
      b.bottom,
      b.top,
      ...p.apertures.flatMap((o) => [
        Math.max(b.bottom, o.y - o.height / 2),
        Math.min(b.top, o.y + o.height / 2),
      ]),
    ]),
  ].sort((a, c) => a - c);
  // One Shape per connected horizontal solid run; avoid overlapped infill and
  // preserve every millimeter of the original exterior rectangle.
  const solids: [number, number][][] = [];
  for (let j = 0; j < ys.length - 1; j++) {
    let start: number | null = null;
    for (let i = 0; i < xs.length - 1; i++) {
      const x = (xs[i] + xs[i + 1]) / 2,
        y = (ys[j] + ys[j + 1]) / 2;
      const hole = p.apertures.some(
        (o) =>
          Math.abs(x - o.x) < o.width / 2 - 1e-8 &&
          Math.abs(y - o.y) < o.height / 2 - 1e-8,
      );
      if (!hole && start === null) start = xs[i];
      if (start !== null && (hole || i === xs.length - 2)) {
        const end = hole ? xs[i] : xs[i + 1];
        if (end - start > 1e-7 && ys[j + 1] - ys[j] > 1e-7)
          solids.push([
            [start, ys[j]],
            [end, ys[j]],
            [end, ys[j + 1]],
            [start, ys[j + 1]],
          ]);
        start = null;
      }
    }
  }
  // Build into one buffer so no per-cell meshes are mounted in the scene.
  const geometries = solids.map((poly) => facadeWallGeometry(poly, [], 0.22));
  const geometry = mergeGeometries(geometries, false)!;
  for (const g of geometries) g.dispose();
  return geometry;
};

export const katharinenAttachedContextWalls = (
  building: NeighborhoodBuilding,
) => {
  const reg = registrations.find(
    (r) => building.id === `DEST_DESTLIKA0000SG2${r.id}`,
  );
  if (!reg) return building.walls;
  const passage = passageFaces[reg.id as keyof typeof passageFaces] ?? [];
  const offsets = new Set<number>(
    [...reg.white, ...reg.blue, ...reg.porch, ...passage].flatMap((o) => [
      o,
      o + 9,
    ]),
  );
  return building.walls.filter((_, i) => !offsets.has(Math.floor(i / 9) * 9));
};

/** More numerous, slimmer vertical slits on the attached wing, separately from
 * the first section's existing south-gable screen profile. */
export const attachedScreenGeometry = () => {
  const width = 2.91,
    height = 2.15;
  const shape = facadeOutlineShape([
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2],
  ]);
  const hole = (points: [number, number][]) => {
    const path = new Path();
    points.forEach(([x, y], i) =>
      i
        ? path.lineTo((x - 0.5) * width, (y - 0.5) * height)
        : path.moveTo((x - 0.5) * width, (y - 0.5) * height),
    );
    path.closePath();
    shape.holes.push(path);
  };
  for (let n = 0; n < 6; n++) {
    const x = 0.08 + n * 0.168;
    hole([
      [x - 0.028, 0.96],
      [x + 0.028, 0.96],
      [x + 0.005, 0.535],
      [x - 0.005, 0.535],
    ]);
    hole([
      [x - 0.028, 0.04],
      [x - 0.005, 0.465],
      [x + 0.005, 0.465],
      [x + 0.028, 0.04],
    ]);
  }
  for (let n = 0; n < 5; n++) {
    const x = 0.164 + n * 0.168;
    hole([
      [x - 0.004, 0.94],
      [x + 0.004, 0.94],
      [x + 0.027, 0.5],
      [x + 0.004, 0.06],
      [x - 0.004, 0.06],
      [x - 0.027, 0.5],
    ]);
  }
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 1,
  });
  geometry.translate(0, 0, -0.15);
  return geometry;
};
