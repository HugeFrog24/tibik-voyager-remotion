import { boxAdder } from "./boxLayout.ts";
import { Vector3 } from "three";
import {
  terrainHeight,
  type NeighborhoodData,
  type SchoolWestFacade,
} from "./neighborhoodData.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import type { FacadePanel } from "./facadeTypes.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import type { FacadeRailSegment } from "./FacadeRail";
import {
  groundLevelEntrance,
  schoolEntranceOpening,
} from "./schoolEntranceLayout.ts";
import { FAN_BENCH } from "./fanBenchLayout.ts";
import { SCHOOL_MAIN_FLOOR } from "./schoolInteriorDatum.ts";

export type WestPanel = FacadePanel & { source: SchoolWestFacade };
// User confirms this is level with the north hallway; supersedes the DOM-only estimate.
export const AULA_TERRACE_FLOOR = SCHOOL_MAIN_FLOOR;
// Both flights meet the yard on the transverse line through the fan-bench hub.
export const aulaStairGroundU = (panel: FacadePanel) =>
  new Vector3(FAN_BENCH.center[0], 0, FAN_BENCH.center[1])
    .sub(panel.origin)
    .dot(panel.tangent);

/** @internal Test/build inspection API; retained outside the render graph. */
export const westPanelPoint = (
  panel: FacadePanel,
  u: number,
  y: number,
  out = 0,
) =>
  panel.origin
    .clone()
    .addScaledVector(panel.tangent, u)
    .add(new Vector3(0, y, 0))
    .addScaledVector(panel.normal, out);

export const westEntrance = (panel: FacadePanel, data: NeighborhoodData) => {
  const center = (panel.bounds.left + panel.bounds.right) / 2;
  return groundLevelEntrance(panel, data, center, 3.2);
};

export const westPanels = (data: NeighborhoodData): WestPanel[] =>
  data.schoolWestFacades.map((source) => {
    const panel = { ...facadePanel(source), source };
    const { left, right, bottom, top } = panel.bounds,
      span = right - left;
    if (source.profile === "aula") {
      const pitch = span / 10,
        sill = AULA_TERRACE_FLOOR + 0.14,
        height = top - 0.37 - sill;
      for (let bay = 0; bay < 10; bay++)
        panel.openings.push({
          x: left + (bay + 0.5) * pitch,
          y: sill + height / 2,
          width: pitch - 0.2,
          height,
          panes: 2,
          transoms: [2.15, 3.75, 5.05],
          sill: false,
        });
    } else if (source.profile === "link-entry") {
      const pitch = (span - 0.5) / 3;
      for (let bay = 0; bay < 3; bay++) {
        const x = left + 0.25 + (bay + 0.5) * pitch,
          width = pitch - 0.22;
        panel.openings.push({
          x,
          y: bottom + 4.42 + 0.45,
          width,
          height: 0.9,
          panes: 4,
          layout: "four-over-two",
        });
        if (bay !== 1)
          panel.openings.push({
            x,
            y: bottom + 0.75 + 0.81,
            width,
            height: 1.62,
            panes: 4,
            layout: "four-over-two",
          });
      }
      const entry = westEntrance(panel, data);
      panel.openings.push(schoolEntranceOpening(entry));
    } else if (source.profile === "van-high-strip") {
      // User's March 2025 yard photo: four low lights high on the ground floor,
      // above the parked van. The rest of this wall is uninterrupted plaster.
      const pitch = (span - 0.8) / 4;
      for (let bay = 0; bay < 4; bay++)
        panel.openings.push({
          x: left + 0.4 + (bay + 0.5) * pitch,
          y: bottom + 2.65 + 0.3,
          width: pitch - 0.14,
          height: 0.6,
          panes: 1,
          transoms: [],
        });
    }
    return panel;
  });

export const aulaTerraceLayout = (
  panel: FacadePanel,
  data: NeighborhoodData,
) => {
  const boxes: FacadeBox[] = [],
    rails: FacadeRailSegment[] = [];
  const left = panel.bounds.left - 0.15,
    right = panel.bounds.right + 0.15,
    center = (left + right) / 2;
  const floor = AULA_TERRACE_FLOOR,
    depth = 9.0,
    stairWidth = 3.6,
    stairRun = aulaStairGroundU(panel) - right,
    stairSteps = 12;
  const stairCenterOut = 7.0;
  const add = boxAdder(boxes);
  const groundAt = (u: number, out: number) => {
    const p = westPanelPoint(panel, u, 0, out);
    return terrainHeight(data, p.x, p.z);
  };
  add(center, floor - 0.16, depth / 2, right - left, 0.3, depth, "#9d7168");
  const cols = Math.ceil((right - left) / 0.6),
    rows = 15,
    w = (right - left - 0.32) / cols,
    d = (depth - 0.32) / rows;
  for (let col = 0; col < cols; col++)
    for (let row = 0; row < rows; row++) {
      add(
        left + 0.16 + (col + 0.5) * w,
        floor - 0.016,
        0.16 + (row + 0.5) * d,
        w - 0.012,
        0.035,
        d - 0.012,
        (col * 7 + row * 11) % 4 === 0 ? "#b0877b" : "#a37d72",
      );
    }
  // Pale coping and full-height retaining edges meet the varying DGM below the deck.
  for (let segment = 0; segment < 24; segment++) {
    const u = left + ((segment + 0.5) * (right - left)) / 24,
      width = (right - left) / 24;
    const base = groundAt(u, depth) - 0.07;
    add(
      u,
      (floor + base) / 2,
      depth - 0.12,
      width + 0.005,
      floor - base,
      0.24,
      "#bbbbb0",
    );
    add(u, floor - 0.01, depth - 0.1, width + 0.005, 0.1, 0.25, "#dfdfd1");
  }
  for (const edge of [left, right])
    for (let segment = 0; segment < 12; segment++) {
      const out = ((segment + 0.5) * depth) / 12,
        base = groundAt(edge, out) - 0.07;
      add(
        edge,
        (floor + base) / 2,
        out,
        0.22,
        floor - base,
        depth / 12 + 0.006,
        "#c2c2b5",
      );
      // Keep the side stair entrance flush with the deck, without a coping lip.
      if (edge === left || Math.abs(out - stairCenterOut) > stairWidth / 2) {
        add(edge, floor - 0.01, out, 0.25, 0.1, depth / 12, "#dfdfd1");
      }
    }
  // The user's closer north-side view shows a dark louvered vent in the terrace return.
  add(left - 0.125, 9.45, 2.25, 0.04, 0.52, 0.52, "#aeb4ac");
  add(left - 0.15, 9.45, 2.25, 0.02, 0.43, 0.43, "#384b55");
  for (let i = 0; i < 7; i++)
    add(left - 0.169, 9.28 + i * 0.056, 2.25, 0.014, 0.022, 0.4, "#657984");
  // Two small checkerboard insets visible on the terrace; their tile scale is interpreted.
  for (const sign of [-1, 1])
    for (let col = 0; col < 6; col++)
      for (let row = 0; row < 6; row++) {
        add(
          center + sign * 5.9 + (col - 2.5) * 0.23,
          floor + 0.007,
          depth - 2.1 + (row - 2.5) * 0.23,
          0.222,
          0.018,
          0.222,
          (col + row) % 2 ? "#c8c9bd" : "#596568",
        );
      }
  const railLine = (a: [number, number, number], b: [number, number, number]) =>
    rails.push({ a, b });
  const railEdge = depth + 0.015;
  // User correction: stairs leave the south side near its outer west corner; the front edge stays closed.
  for (const height of [0.5, 1.02])
    railLine(
      [left, floor + height, railEdge],
      [right, floor + height, railEdge],
    );
  for (let post = 0; post <= 17; post++) {
    const u = left + ((right - left) * post) / 17;
    railLine([u, floor, railEdge], [u, floor + 1.02, railEdge]);
  }
  for (const edge of [left, right]) {
    const intervals =
      edge === left
        ? [[0.05, depth]]
        : [
            [0.05, stairCenterOut - stairWidth / 2],
            [stairCenterOut + stairWidth / 2, depth],
          ];
    for (const [a, b] of intervals) {
      for (const height of [0.5, 1.02])
        railLine([edge, floor + height, a], [edge, floor + height, b]);
      const posts = Math.max(1, Math.ceil((b - a) / 1.1));
      for (let post = 0; post <= posts; post++) {
        const out = a + ((b - a) * post) / posts;
        railLine([edge, floor, out], [edge, floor + 1.02, out]);
      }
    }
  }
  const ground = groundAt(right + stairRun, stairCenterOut) + 0.025,
    rise = (floor - ground) / stairSteps;
  for (let step = 0; step < stairSteps; step++) {
    const u = right + ((step + 0.5) * stairRun) / stairSteps,
      y = floor - step * rise,
      base = groundAt(u, stairCenterOut) - 0.06;
    add(
      u,
      (y + base) / 2,
      stairCenterOut,
      stairRun / stairSteps + 0.006,
      y - base,
      stairWidth,
      "#b6b8aa",
    );
    add(
      u - stairRun / stairSteps / 2 + 0.045,
      y + 0.008,
      stairCenterOut,
      0.06,
      0.025,
      stairWidth,
      "#e2dfcd",
    );
  }
  for (const sign of [-1, 1]) {
    const out = stairCenterOut + sign * (stairWidth / 2 - 0.06);
    railLine(
      [right, floor + 1.02, out],
      [right + stairRun, ground + rise + 1.02, out],
    );
    for (const t of [0, 1 / 3, 2 / 3, 1]) {
      const u = right + t * stairRun,
        y = floor + t * (ground + rise - floor);
      railLine([u, y, out], [u, y + 1.02, out]);
    }
  }
  return {
    boxes,
    rails,
    floor,
    depth,
    stairWidth,
    stairRun,
    stairSteps,
    stairRise: rise,
    groundAt,
    center,
    stairCenterOut,
    stairStartU: right,
    stairSide: "south" as const,
    umbrellas: [0.18, 0.4, 0.62, 0.84].map(
      (t) =>
        [left + t * (right - left), floor, depth - 1.0] as [
          number,
          number,
          number,
        ],
    ),
  };
};
