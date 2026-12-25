import { ExtrudeGeometry, Path } from "three";
import type {
  NeighborhoodBuilding,
  NeighborhoodData,
} from "./neighborhoodData.ts";
import { terrainSurfaceHeight } from "./neighborhoodData.ts";
import type { FacadePanel } from "./facadeTypes.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import { facadeOutlineShape } from "./facadeGeometry.ts";

// Original float offsets, before any filtering. West/south faces and all roofs
// remain source-owned. The small SG0E volume adjoins the entrance of no. 13.
const SEALED_ROW_REGISTRATIONS = [
  {
    suffix: "A",
    number: 15,
    north: [18, 36, 90, 108, 180, 198],
    porch: [126, 144, 162],
    porchFront: 162,
    center: -159.699,
  },
  {
    suffix: "B",
    number: 14,
    north: [0, 36, 90, 108, 180],
    porch: [126, 144, 162],
    porchFront: 126,
    center: -132.222,
  },
  {
    suffix: "F",
    number: 13,
    north: [18, 54, 90, 108, 126, 144, 216],
    porch: [162, 180, 198],
    porchFront: 180,
    center: -103.561,
  },
  {
    suffix: "K",
    number: 12,
    north: [0, 36, 90, 108, 126, 198],
    porch: [144, 162, 180],
    porchFront: 144,
    center: -75.995,
  },
] as const;
export const SEALED_ROW_PITCH = 2.94;
export type SealedOpening = {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: "window" | "screen" | "cement" | "shutter" | "portal" | "loggia";
  panes: number;
  row: number;
  bay: number;
};
export type SealedPanel = FacadePanel & {
  buildingId: string;
  house: number;
  profile: "north" | "east" | "porch";
  apertures: SealedOpening[];
  bays: { x: number; width: number }[];
};
const buildingFor = (data: NeighborhoodData, suffix: string) =>
  data.buildings.find((b) => b.id === `DEST_DESTLIKA0000SG0${suffix}`)!;
const sourceFace = (b: NeighborhoodBuilding, offset: number) => {
  const v = (n: number) =>
    b.walls.slice(offset + n * 3, offset + n * 3 + 3) as [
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
const localX = (p: FacadePanel, x: number) => (x - p.origin.x) / p.tangent.x;
export const sealedRowPanels = (data: NeighborhoodData): SealedPanel[] => {
  const panels: SealedPanel[] = [];
  for (const reg of SEALED_ROW_REGISTRATIONS) {
    const b = buildingFor(data, reg.suffix);
    const faces = reg.north.map((offset) => sourceFace(b, offset));
    const points = faces.flatMap((f) => f.source.points);
    const west = points.reduce((a, c) => (c[0] < a[0] ? c : a));
    const east = points.reduce((a, c) => (c[0] > a[0] ? c : a));
    const bottom = Math.min(...points.map((v) => v[1]));
    const top = Math.max(...points.map((v) => v[1]));
    // Join the source's coplanar split rectangles; sub-centimetre import seams
    // do not become false vertical piers across the visible window schedule.
    const p: SealedPanel = {
      ...facadePanel({
        sourceWallIndex: -1,
        sourceTriangleOffsets: reg.north.flatMap((i) => [i, i + 9]),
        points: [
          [east[0], bottom, east[2]],
          [west[0], bottom, west[2]],
          [west[0], top, west[2]],
          [east[0], top, east[2]],
        ],
      }),
      buildingId: b.id,
      house: reg.number,
      profile: "north",
      apertures: [],
      bays: [],
    };
    const core = localX(p, reg.center),
      centerWidth = 2.8;
    // Seven structural bays: wide / narrow / wide / central / wide / narrow /
    // wide. The end blocks retain their extra concrete gable-return margins.
    const left = reg.suffix === "K" ? 2.75 : 0.28;
    const right = p.bounds.right - (reg.suffix === "A" ? 3.65 : 0.28);
    const edges = [left];
    const half = core - centerWidth / 2 - left;
    for (const fraction of [0.4, 0.6, 1]) edges.push(left + half * fraction);
    edges.push(core + centerWidth / 2);
    const other = right - edges[4];
    for (const fraction of [0.4, 0.6, 1])
      edges.push(edges[4] + other * fraction);
    p.bays = edges
      .slice(0, -1)
      .map((a, i) => ({ x: (a + edges[i + 1]) / 2, width: edges[i + 1] - a }));
    for (let row = 0; row < 10; row++) {
      const y = top - 1.6 - (9 - row) * SEALED_ROW_PITCH;
      p.bays.forEach((bay, column) => {
        if ([2, 5, 8].includes(row) && column >= 2 && column <= 4) {
          p.apertures.push({
            x: bay.x,
            y,
            width: bay.width - 0.22,
            height: 2.05,
            kind: "screen",
            panes: column === 3 ? 0 : 1,
            row,
            bay: column,
          });
        } else {
          const count = [1, 3, 5].includes(column) ? 1 : 2;
          for (let n = 0; n < count; n++) {
            const x =
              bay.x + (count === 1 ? 0 : (n ? 1 : -1) * (bay.width / 2 - 0.91));
            // Obscured bays continue the observed sealed/roller-shutter mix.
            const sealed =
              row === 0 ||
              (row === 1 && column >= 2 && column <= 4 && reg.number !== 15);
            p.apertures.push({
              x,
              y,
              width: column === 3 ? 2.12 : 1.48,
              height: 1.48,
              kind: sealed
                ? (column + n + reg.number) % 4 === 0
                  ? "shutter"
                  : "cement"
                : "window",
              panes: column === 3 ? 3 : 2,
              row,
              bay: column,
            });
          }
        }
      });
    }
    if (reg.number === 13)
      p.apertures.push({
        x: core,
        y: bottom + 2.15,
        width: 1.95,
        height: 2.15,
        kind: "portal",
        panes: 0,
        row: 0,
        bay: -1,
      });
    panels.push(p);
    for (const offset of reg.porch) {
      const q: SealedPanel = {
        ...sourceFace(b, offset),
        buildingId: b.id,
        house: reg.number,
        profile: "porch",
        apertures: [],
        bays: [],
      };
      if (offset === reg.porchFront && reg.number === 13)
        q.apertures.push({
          x: (q.bounds.left + q.bounds.right) / 2,
          y: q.bounds.bottom + 1.8,
          width: 2,
          height: 3.35,
          kind: "portal",
          panes: 0,
          row: 0,
          bay: -1,
        });
      panels.push(q);
    }
    if (reg.suffix === "K") {
      const q: SealedPanel = {
        ...sourceFace(b, 18),
        buildingId: b.id,
        house: 12,
        profile: "east",
        apertures: [],
        bays: [],
      };
      const width = q.bounds.right - q.bounds.left;
      for (let row = 1; row < 10; row++)
        q.apertures.push({
          x: q.bounds.left + width * 0.49,
          y: top - 1.6 - (9 - row) * SEALED_ROW_PITCH,
          width: width * 0.65,
          height: 2.68,
          kind: "loggia",
          panes: 0,
          row,
          bay: 0,
        });
      panels.push(q);
    }
  }
  const annex = buildingFor(data, "E");
  for (const offset of [0, 18, 54])
    panels.push({
      ...sourceFace(annex, offset),
      buildingId: annex.id,
      house: 13,
      profile: "porch",
      apertures: [],
      bays: [],
    });
  return panels;
};

export const sealedRowContextWalls = (b: NeighborhoodBuilding) => {
  const reg = SEALED_ROW_REGISTRATIONS.find(
    (r) => b.id === `DEST_DESTLIKA0000SG0${r.suffix}`,
  );
  const offsets = reg
    ? [...reg.north, ...reg.porch, ...(reg.suffix === "K" ? [18] : [])]
    : b.id === "DEST_DESTLIKA0000SG0E"
      ? [0, 18, 54]
      : [];
  const mask = new Set(offsets.flatMap((i) => [i, i + 9]));
  return b.walls.filter((_, i) => !mask.has(Math.floor(i / 9) * 9));
};

/** Real diamond perforations, four holes high. The inset little windows at the
 * outside ends of the broad panels are independent apertures, not decals. */
export const sealedDiamondScreen = (o: SealedOpening) => {
  const w = o.width,
    h = o.height,
    shape = facadeOutlineShape([
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2, h / 2],
    ]);
  const columns = o.bay === 3 ? 4 : 9;
  const windowX = o.bay === 2 ? -w / 2 + 0.72 : w / 2 - 0.72;
  const hole = (points: [number, number][]) => {
    const path = new Path();
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    shape.holes.push(path);
  };
  if (o.panes)
    hole([
      [windowX - 0.48, -0.5],
      [windowX - 0.48, 0.82],
      [windowX + 0.48, 0.82],
      [windowX + 0.48, -0.5],
    ]);
  for (let col = 0; col < columns; col++)
    for (let row = 0; row < 4; row++) {
      const x = -w / 2 + ((col + 0.5) * w) / columns,
        y = -h / 2 + ((row + 0.5) * h) / 4;
      const rx = (w / columns) * 0.36,
        ry = (h / 4) * 0.43;
      if (
        o.panes &&
        Math.abs(x - windowX) < 0.48 + rx + 0.025 &&
        y + ry > -0.5 &&
        y - ry < 0.82
      )
        continue;
      hole([
        [x - rx, y],
        [x, y + ry],
        [x + rx, y],
        [x, y - ry],
      ]);
    }
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.13,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -0.13);
  return { geometry, windowX };
};

export const sealedCellarWells = (data: NeighborhoodData) => {
  const northPanels = sealedRowPanels(data);
  return SEALED_ROW_REGISTRATIONS.map((reg) => {
    const b = buildingFor(data, reg.suffix),
      p = sourceFace(b, reg.porchFront);
    const north = northPanels.find(
      (q) => q.house === reg.number && q.profile === "north",
    )!;
    const eastX = Math.max(...p.source.points.map((v) => v[0]));
    const width = 5.9,
      depth = 4.8;
    // User correction: the stair flight runs left/right, parallel to the north
    // facade, descending toward the entrance-box side. Keep its long footprint
    // east of the porch, rather than cutting across the sidewalk toward the wall.
    const start = north.origin
      .clone()
      .addScaledVector(north.tangent, localX(north, eastX + 0.3))
      .addScaledVector(north.normal, 0.18);
    const wellFrame = {
      ...north,
      origin: start,
      tangent: north.normal.clone(),
      normal: north.tangent.clone().negate(),
    };
    const center = width / 2;
    const world = (u: number, v: number) =>
      wellFrame.origin
        .clone()
        .addScaledVector(wellFrame.tangent, u)
        .addScaledVector(wellFrame.normal, v);
    const polygon = [
      [center - width / 2, 0],
      [center + width / 2, 0],
      [center + width / 2, depth],
      [center - width / 2, depth],
    ].map(([u, v]) => {
      const q = world(u, v);
      return [q.x, q.z] as [number, number];
    });
    const mouth = world(center, depth);
    const grade = terrainSurfaceHeight(data, mouth.x, mouth.z),
      floor = grade - 1.95;
    return {
      house: reg.number,
      p: wellFrame,
      facade: north,
      center,
      width,
      depth,
      polygon,
      grade,
      floor,
      flight: {
        x: width / 4,
        width: width / 2,
        start: depth / 2,
        end: depth - 0.05,
        risers: 12,
      },
      world,
    };
  });
};
