import { Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type AwoFacadeSource,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import {
  facadePanel,
  insideCourtyardPolygon,
} from "./schoolCourtyardLayout.ts";
import type { FacadePanel } from "./facadeTypes.ts";

export const AWO_BUILDING_IDS = [
  "DEST_DESTLIKA00098Y3z",
  "DEST_DESTLIKA00098Y3x",
  "DEST_DESTLIKA00098Y3B",
  "DEST_DESTLIKA0000SG4D",
];
export const UTILITY_SHED_ID = "DEST_DESTLIKA0006lQgd";
const AWO_GREEN_COLORS = [
  "#338647",
  "#439539",
  "#599d41",
  "#369e4c",
  "#4eaf47",
  "#73b744",
  "#8abd54",
  "#a0c86c",
];
type AwoOpening = {
  x: number;
  y: number;
  width: number;
  height: number;
  panes: number;
  door?: boolean;
  tall?: boolean;
};
export type AwoPanel = Omit<FacadePanel, "source" | "openings"> & {
  source: AwoFacadeSource;
  openings: AwoOpening[];
};

export const awoPoint = (panel: AwoPanel, u: number, y: number, out = 0) =>
  panel.origin
    .clone()
    .addScaledVector(panel.tangent, u)
    .add(new Vector3(0, y, 0))
    .addScaledVector(panel.normal, out);

export const awoEntrance = (panel: AwoPanel, data: NeighborhoodData) => {
  // The door is at the green-wing end of the measured 22.9 m foyer frontage.
  const center = panel.bounds.left + 4.7;
  const point = awoPoint(panel, center, 0, 4.8);
  const ground = terrainSurfaceHeight(data, point.x, point.z);
  return {
    center,
    floor: ground + 0.9,
    ground,
    width: 4.8,
    height: 2.64,
    steps: 6,
    run: 2.5,
    stairWidth: 3.2,
    landingDepth: 2.35,
    rampLength: 13.0,
  };
};

export const awoPanels = (data: NeighborhoodData): AwoPanel[] =>
  data.awoFacades.map((source) => {
    const panel: AwoPanel = { ...facadePanel(source), source, openings: [] };
    const { left, right, bottom, top } = panel.bounds,
      span = right - left;
    // These faces meet other surveyed building parts. Only the exposed upper
    // strip can receive windows; a party wall is not an exterior opening.
    const partyTop =
      source.buildingId === "DEST_DESTLIKA00098Y3B"
        ? source.sourceWallIndex === 0
          ? Infinity
          : source.sourceWallIndex === 4
            ? 13.26
            : source.sourceWallIndex === 5
              ? 12.73
              : -Infinity
        : source.buildingId === "DEST_DESTLIKA00098Y3x" &&
            source.sourceWallIndex === 66
          ? 12.73
          : -Infinity;
    const add = (opening: AwoOpening) => {
      if (opening.y - opening.height / 2 < partyTop + 0.1) return;
      if (
        [-1, 1].every((sx) =>
          [-1, 1].every((sy) =>
            insideCourtyardPolygon(
              opening.x + sx * (opening.width / 2 + 0.12),
              opening.y + sy * (opening.height / 2 + 0.1),
              panel.polygon,
            ),
          ),
        )
      )
        panel.openings.push(opening);
    };
    if (source.profile === "pavilion") {
      if (source.sourceWallIndex === 116) {
        const entry = awoEntrance(panel, data);
        add({
          x: entry.center,
          y: entry.floor + entry.height / 2,
          width: entry.width,
          height: entry.height,
          panes: 4,
          door: true,
        });
      } else if (span > 3.5) {
        add({
          x: (left + right) / 2,
          y: bottom + 2.0,
          width: Math.min(span - 0.6, 3.0),
          height: 2.45,
          panes: 2,
        });
      }
      return panel;
    }
    if (span < 1.3) return panel;
    if (source.profile === "green-curve" && source.sourceWallIndex === 95) {
      add({
        x: left + 0.85,
        y: bottom + 5.55,
        width: 0.72,
        height: 9.45,
        panes: 1,
        tall: true,
      });
      for (let row = 0; row < 3; row++)
        add({
          x: right - 0.85,
          y: bottom + 1.1 + row * 3.35 + 0.92,
          width: 0.76,
          height: 1.84,
          panes: 1,
        });
      return panel;
    }
    const green = source.profile === "green-curve",
      legacy = source.profile === "legacy";
    const count = Math.max(1, Math.round(span / (green ? 3.15 : 3.7))),
      pitch = span / count;
    const rows = legacy ? Math.max(1, Math.round((top - bottom) / 3.25)) : 3;
    for (let row = 0; row < rows; row++)
      for (let bay = 0; bay < count; bay++) {
        const paired = !green || (bay + source.sourceWallIndex) % 3 === 1;
        const width = Math.min(
          pitch - 0.6,
          green ? (paired ? 1.87 : 0.78) : 2.65,
        );
        const floor = legacy ? bottom : 8.94;
        const height = green ? 1.84 : legacy ? 1.48 : 1.75;
        add({
          x: left + (bay + 0.5) * pitch,
          y: floor + 1.08 + row * (legacy ? 3.05 : 3.35) + height / 2,
          width,
          height,
          panes: paired ? 2 : 1,
        });
      }
    return panel;
  });

export type FacadeTile = {
  left: number;
  right: number;
  bottom: number;
  top: number;
  color: string;
};
const subtractOpening = (tile: FacadeTile, o: AwoOpening): FacadeTile[] => {
  const l = Math.max(tile.left, o.x - o.width / 2),
    r = Math.min(tile.right, o.x + o.width / 2);
  const b = Math.max(tile.bottom, o.y - o.height / 2),
    t = Math.min(tile.top, o.y + o.height / 2);
  if (l >= r || b >= t) return [tile];
  return [
    { ...tile, right: l },
    { ...tile, left: r },
    { ...tile, left: l, right: r, top: b },
    { ...tile, left: l, right: r, bottom: t },
  ].filter((p) => p.right - p.left > 0.001 && p.top - p.bottom > 0.001);
};

/** Colored cladding follows each surveyed facet; openings are cut out of every cell. */
export const awoCladding = (panel: AwoPanel): FacadeTile[] => {
  if (
    panel.source.profile !== "green-curve" &&
    panel.source.profile !== "pavilion"
  )
    return [];
  const green = panel.source.profile === "green-curve",
    tiles: FacadeTile[] = [];
  const widths = green ? [0.58, 0.92, 0.46, 0.75, 0.62, 1.02, 0.54] : [1.18];
  const { left, right, bottom, top } = panel.bounds;
  for (let x = left, col = 0; x < right; col++) {
    const end = Math.min(
      right,
      x + widths[(col + panel.source.sourceWallIndex) % widths.length],
    );
    const rowHeight = green ? (20.078 - 8.94) / 6 : (top - bottom) / 2;
    for (let row = 0; row < (green ? 6 : 2); row++) {
      const y = bottom + row * rowHeight;
      const drift =
        col % 4 === 0 ? Math.floor(row / 2) : col % 3 === 0 ? row % 2 : 0;
      const tile: FacadeTile = {
        left: x + 0.003,
        right: end - 0.003,
        bottom: y + 0.003,
        top: Math.min(top, y + rowHeight) - 0.003,
        color: green
          ? AWO_GREEN_COLORS[
              (col * 5 + panel.source.sourceWallIndex * 7 + drift) %
                AWO_GREEN_COLORS.length
            ]
          : (col + row) % 3 === 0
            ? "#303f46"
            : "#28373e",
      };
      let parts = [tile];
      for (const opening of panel.openings)
        parts = parts.flatMap((part) => subtractOpening(part, opening));
      tiles.push(
        ...parts.filter(
          (part) => part.right > part.left && part.top > part.bottom,
        ),
      );
    }
    x = end;
  }
  return tiles;
};

export const awoRetainedWalls = (data: NeighborhoodData, panels: AwoPanel[]) =>
  data.buildings
    .filter((building) => AWO_BUILDING_IDS.includes(building.id))
    .flatMap((building) => {
      const offsets = new Set(
        panels
          .filter((panel) => panel.source.buildingId === building.id)
          .flatMap((panel) => panel.source.sourceTriangleOffsets),
      );
      return building.walls.filter(
        (_, i) => !offsets.has(Math.floor(i / 9) * 9),
      );
    });
