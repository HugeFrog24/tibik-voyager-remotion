import type {
  NeighborhoodBuilding,
  NeighborhoodData,
} from "./neighborhoodData.ts";
import type { FacadePanel } from "./facadeTypes.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import {
  sealedRowContextWalls,
  sealedRowPanels,
  SEALED_ROW_PITCH,
} from "./zscherbenerSealedLayout.ts";

const registrations = [
  { suffix: "A", south: 72, west: 0 },
  { suffix: "B", south: 72 },
  { suffix: "F", south: 36 },
  { suffix: "K", south: 54 },
] as const;
export type RearOpening = {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: "window" | "cement" | "shutter" | "loggia" | "vent";
  panes: number;
  transom: boolean;
  row: number;
  bay: number;
};
export type RearPanel = FacadePanel & {
  buildingId: string;
  house: number;
  profile: "south" | "west";
  apertures: RearOpening[];
  bays: { x: number; width: number; column: number }[];
};
const sourceFace = (b: NeighborhoodBuilding, offset: number) => {
  const points = [0, 1, 2, 4].map(
    (n) =>
      b.walls.slice(offset + n * 3, offset + n * 3 + 3) as [
        number,
        number,
        number,
      ],
  );
  return facadePanel({
    sourceWallIndex: offset / 18,
    sourceTriangleOffsets: [offset, offset + 9],
    points,
  });
};

/** Observed southern sash types and west loggias, registered to the retained
 * four source house parts. Hidden sealing/occupancy is an interpreted schedule. */
export const sealedRearPanels = (data: NeighborhoodData): RearPanel[] => {
  const fronts = sealedRowPanels(data).filter((p) => p.profile === "north"),
    panels: RearPanel[] = [];
  for (const reg of registrations) {
    const b = data.buildings.find(
        (b) => b.id === `DEST_DESTLIKA0000SG0${reg.suffix}`,
      )!,
      front = fronts.find((p) => p.buildingId === b.id)!;
    const p: RearPanel = {
      ...sourceFace(b, reg.south),
      buildingId: b.id,
      house: front.house,
      profile: "south",
      apertures: [],
      bays: [],
    };
    p.bays = front.bays
      .map((bay, column) => {
        const ratio =
          (p.bounds.right - p.bounds.left) /
          (front.bounds.right - front.bounds.left);
        return {
          x: p.bounds.left + (front.bounds.right - bay.x) * ratio,
          width: bay.width * ratio,
          column: 6 - column,
        };
      })
      .sort((a, b) => a.x - b.x);
    if (reg.suffix === "A") {
      const bay = p.bays[0],
        end = bay.x + bay.width / 2;
      bay.x = (p.bounds.left + 1.8 + end) / 2;
      bay.width = end - p.bounds.left - 1.8;
    }
    if (reg.suffix === "K") {
      const bay = p.bays[p.bays.length - 1],
        start = bay.x - bay.width / 2;
      bay.x = (start + p.bounds.right - 1.8) / 2;
      bay.width = p.bounds.right - 1.8 - start;
    }
    for (let row = 0; row < 10; row++)
      for (const bay of p.bays) {
        const y = p.bounds.top - 1.6 - (9 - row) * SEALED_ROW_PITCH,
          column = bay.column;
        const narrow = [1, 3, 5].includes(column),
          central = column === 3;
        const add = (
          x: number,
          width: number,
          small: boolean,
          part: number,
        ) => {
          const o: RearOpening = {
            x,
            y: y + (small ? 0.27 : 0),
            width,
            height: small ? 1.12 : 1.72,
            kind:
              row === 0
                ? (column + part + p.house) % 4 === 0
                  ? "cement"
                  : "shutter"
                : "window",
            panes: small ? 2 : 3,
            transom: !small,
            row,
            bay: column,
          };
          p.apertures.push(o);
        };
        if (narrow)
          add(
            bay.x,
            central ? 2.12 : Math.min(1.14, bay.width - 0.25),
            !central,
            0,
          );
        else {
          const bigLeft = [2, 6].includes(column),
            largeWidth = Math.min(2.28, bay.width * 0.49),
            smallWidth = 1.02;
          const bigX =
            bay.x +
            (bigLeft ? -1 : 1) * (bay.width / 2 - 0.22 - largeWidth / 2);
          add(bigX, largeWidth, false, 0);
          // The two end rooms abutting the gable loggias have ribbed blank infill
          // on the outer side, rather than a fictitious additional little window.
          if (
            !(
              (reg.suffix === "A" && column === 0) ||
              (reg.suffix === "K" && column === 6)
            )
          )
            add(
              bay.x +
                (bigLeft ? 1 : -1) * (bay.width / 2 - 0.22 - smallWidth / 2),
              smallWidth,
              true,
              1,
            );
        }
      }
    panels.push(p);
    if ("west" in reg) {
      const q: RearPanel = {
        ...sourceFace(b, reg.west),
        buildingId: b.id,
        house: 15,
        profile: "west",
        apertures: [],
        bays: [],
      };
      const width = q.bounds.right - q.bounds.left;
      for (let row = 1; row < 10; row++)
        q.apertures.push({
          x: q.bounds.left + width * 0.615,
          y: q.bounds.top - 1.6 - (9 - row) * SEALED_ROW_PITCH,
          width: width * 0.61,
          height: 2.68,
          kind: "loggia",
          panes: 0,
          transom: false,
          row,
          bay: 0,
        });
      q.apertures.push({
        x: q.bounds.left + width * 0.615,
        y: q.bounds.top - 1.6 - 9 * SEALED_ROW_PITCH,
        width: width * 0.61,
        height: 2.68,
        kind: "cement",
        panes: 0,
        transom: false,
        row: 0,
        bay: 0,
      });
      q.apertures.push({
        x: q.bounds.left + width * 0.615,
        y: q.bounds.bottom + 0.5,
        width: width * 0.61,
        height: 0.38,
        kind: "vent",
        panes: 0,
        transom: false,
        row: 0,
        bay: 0,
      });
      panels.push(q);
    }
  }
  return panels;
};

/** Union masks in ORIGINAL source index space. Sequential filtering would move
 * the west/south offsets and remove unrelated completed facade triangles. */
export const sealedRowAllContextWalls = (
  b: NeighborhoodBuilding,
  data: NeighborhoodData,
) => {
  if (!registrations.some((r) => b.id === `DEST_DESTLIKA0000SG0${r.suffix}`))
    return sealedRowContextWalls(b);
  const owned = [...sealedRowPanels(data), ...sealedRearPanels(data)].filter(
    (p) => p.buildingId === b.id,
  );
  const mask = new Set(owned.flatMap((p) => p.source.sourceTriangleOffsets));
  return b.walls.filter((_, i) => !mask.has(Math.floor(i / 9) * 9));
};
