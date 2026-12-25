import { facadeWallGeometry } from "./facadeGeometry.ts";
import type { FacadePanel } from "./facadeTypes.ts";
import type {
  NeighborhoodBuilding,
  NeighborhoodData,
} from "./neighborhoodData.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";

/** West to east, registered to the existing LoD2 row. These are not new boxes. */
const ZERBSTER_ROW_IDS = [
  "DEST_DESTLIKA0000SG4m",
  "DEST_DESTLIKA0000SG4n",
  "DEST_DESTLIKA0000SG4o",
  "DEST_DESTLIKA0000SG4p",
  "DEST_DESTLIKA0000SG4q",
  "DEST_DESTLIKA0000SG4r",
  "DEST_DESTLIKA0000SG4s",
  "DEST_DESTLIKA0000SG4t",
  "DEST_DESTLIKA0000SG4u",
  "DEST_DESTLIKA0000SG4l",
  "DEST_DESTLIKA0000SG4j",
  "DEST_DESTLIKA0000SG4k",
] as const;

type RowOpening = {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: "window" | "vent" | "screen" | "entrance" | "balcony";
  row: number;
  column: number;
};
export type ZerbsterRowPanel = FacadePanel & {
  buildingId: string;
  module: number;
  side: "north" | "south" | "end";
  pitch: number;
  entranceNumber: number;
  apertures: RowOpening[];
};

/** The importer emits each rectangular wall as two adjacent triangles.
 * Retain those exact offsets, including the end returns and all party walls. */
const sourcePanels = (building: NeighborhoodBuilding) => {
  const module = (ZERBSTER_ROW_IDS as readonly string[]).indexOf(building.id);
  if (module < 0) return [];
  const panels: ZerbsterRowPanel[] = [];
  for (let offset = 0; offset < building.walls.length; offset += 18) {
    const vertex = (i: number) =>
      building.walls.slice(offset + i * 3, offset + i * 3 + 3) as [
        number,
        number,
        number,
      ];
    const panel = facadePanel({
      sourceWallIndex: offset / 18,
      sourceTriangleOffsets: [offset, offset + 9],
      points: [vertex(0), vertex(1), vertex(2), vertex(4)],
    });
    const north = panel.normal.z < -0.99,
      south = panel.normal.z > 0.99;
    const end =
      (module === 0 && panel.normal.x < -0.99) ||
      (module === ZERBSTER_ROW_IDS.length - 1 && panel.normal.x > 0.99);
    if (!north && !south && !end) continue;
    panels.push({
      ...panel,
      buildingId: building.id,
      module,
      side: north ? "north" : south ? "south" : "end",
      pitch: (panel.bounds.top - panel.bounds.bottom - 0.55) / 5,
      entranceNumber: 23 - module * 2,
      apertures: [],
    });
  }
  return panels;
};

/** Three ordinary columns per north module, nine half-level screen panels,
 * five occupied levels. Balcony repeats in tree-obscured bays are provisional. */
export const zerbsterRowPanels = (data: NeighborhoodData): ZerbsterRowPanel[] =>
  data.buildings.flatMap(sourcePanels).map((panel) => {
    const { left, right, bottom, top } = panel.bounds,
      span = right - left;
    const fromWest = (fraction: number) =>
      panel.tangent.x > 0 ? left + span * fraction : right - span * fraction;
    const add = (
      kind: RowOpening["kind"],
      x: number,
      y: number,
      width: number,
      height: number,
      row = 0,
      column = 0,
    ) => panel.apertures.push({ kind, x, y, width, height, row, column });
    if (panel.side === "north") {
      const stairX = fromWest(0.63);
      add("entrance", stairX, bottom + 1.12, 1.26, 2.18);
      const screenBottom = bottom + 2.42,
        screenPitch = (top - 0.73 - screenBottom) / 9;
      for (let row = 0; row < 9; row++)
        add(
          "screen",
          stairX,
          screenBottom + (row + 0.5) * screenPitch,
          2.1,
          screenPitch - 0.055,
          row,
        );
      [0.12, 0.36, 0.88].forEach((fraction, column) => {
        const x = fromWest(fraction);
        for (let row = 0; row < 5; row++)
          add(
            "window",
            x,
            bottom + 1.98 + row * panel.pitch,
            1.96,
            1.48,
            row,
            column,
          );
        add("vent", x, bottom + 0.25, 0.65, 0.24, 0, column);
      });
    } else if (panel.side === "south") {
      for (let row = 0; row < 5; row++) {
        const floor = bottom + 0.62 + row * panel.pitch;
        [0.19, 0.435].forEach((fraction, column) =>
          add(
            "balcony",
            fromWest(fraction),
            floor + 1.17,
            Math.min(2.8, span * 0.224),
            2.24,
            row,
            column,
          ),
        );
        add(
          "window",
          fromWest(0.65),
          bottom + 1.98 + row * panel.pitch,
          0.83,
          1.48,
          row,
          2,
        );
        add(
          "window",
          fromWest(0.84),
          bottom + 1.98 + row * panel.pitch,
          1.82,
          1.48,
          row,
          3,
        );
      }
      [0.65, 0.84].forEach((fraction, column) =>
        add("vent", fromWest(fraction), bottom + 0.25, 0.65, 0.24, 0, column),
      );
    }
    return panel;
  });

export const zerbsterRowWallGeometry = (panel: ZerbsterRowPanel) => {
  return facadeWallGeometry(panel.polygon, panel.apertures, .22);
};

export const zerbsterRowContextWalls = (building: NeighborhoodBuilding) => {
  const panels = sourcePanels(building);
  if (!panels.length) return building.walls;
  const offsets = new Set(
    panels.flatMap((p) => p.source.sourceTriangleOffsets),
  );
  return building.walls.filter((_, i) => !offsets.has(Math.floor(i / 9) * 9));
};
