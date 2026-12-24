import type { NeighborhoodData, SchoolEastFacade } from "./neighborhoodData";
import { terrainHeight } from "./neighborhoodData.ts";
import { courtyardPanels, facadePanel } from "./schoolCourtyardLayout.ts";
import type { FacadePanel } from "./facadeTypes.ts";
import { groundLevelEntrance } from "./schoolEntranceLayout.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import type { FacadeRailSegment } from "./FacadeRail.tsx";
import { SCHOOL_MAIN_FLOOR } from "./schoolInteriorDatum.ts";

export type EastPanel = FacadePanel & { source: SchoolEastFacade };
export const eastConnectorEntrance = (
  panel: FacadePanel,
  data: NeighborhoodData,
) =>
  groundLevelEntrance(
    panel,
    data,
    (panel.bounds.left + panel.bounds.right) / 2,
    2.5,
  );

export const eastEntrance = (panel: FacadePanel, data: NeighborhoodData) => {
  const center = (panel.bounds.left + panel.bounds.right) / 2;
  const groundAt = (u: number, out: number) => {
    const p = panel.origin
      .clone()
      .addScaledVector(panel.tangent, u)
      .addScaledVector(panel.normal, out);
    return terrainHeight(data, p.x, p.z);
  };
  return {
    center,
    floor: SCHOOL_MAIN_FLOOR,
    width: 2.48,
    height: Math.min(
      2.44,
      panel.bounds.bottom + 4.22 - SCHOOL_MAIN_FLOOR - 0.08,
    ),
    groundAt,
    landingWidth: 3.4,
    landingDepth: 1.6,
    stairRun: 2.7,
    stairSteps: 12,
    stairWidth: 1.35,
  };
};

export const GYM_ENTRANCE_RAIL_COLOR = "#557c9c";
/** Thin concrete flights leave open shelter recesses beside the solid landing block. */
export const gymEntranceStairsLayout = (
  panel: FacadePanel,
  data: NeighborhoodData,
) => {
  const entry = eastEntrance(panel, data);
  const {
    center,
    floor,
    landingWidth,
    landingDepth,
    stairRun,
    stairSteps,
    stairWidth,
    groundAt,
  } = entry;
  const boxes: (FacadeBox & { rotationZ?: number })[] = [],
    rails: FacadeRailSegment[] = [];
  const add = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    rotationZ = 0,
  ) => boxes.push({ position: [x, y, z], scale: [w, h, d], color, rotationZ });
  const slab = 0.2,
    supportBottom = groundAt(center, 1) - 0.08;
  add(
    center,
    floor - slab / 2,
    landingDepth / 2,
    landingWidth,
    slab,
    landingDepth,
    "#b7bcb3",
  );
  add(
    center,
    (supportBottom + floor - slab) / 2,
    landingDepth / 2,
    landingWidth - 0.18,
    floor - slab - supportBottom,
    landingDepth,
    "#a4aaa1",
  );
  const flights: {
    start: number;
    foot: number;
    ground: number;
    rise: number;
  }[] = [];
  for (const sign of [-1, 1]) {
    const start = center + (sign * landingWidth) / 2,
      foot = start + sign * stairRun;
    const ground = groundAt(foot, 0.95) + 0.025,
      rise = (floor - ground) / stairSteps,
      tread = stairRun / stairSteps;
    flights.push({ start, foot, ground, rise });
    for (let step = 0; step < stairSteps; step++) {
      const x = start + sign * (step + 0.5) * tread,
        top = floor - step * rise;
      add(x, top - 0.07, 0.95, tread + 0.008, 0.14, stairWidth, "#b7bcb3");
      add(
        start + sign * ((step + 1) * tread - 0.025),
        top - rise / 2,
        0.95,
        0.055,
        rise,
        stairWidth,
        "#adb3a9",
      );
      add(x, top + 0.008, 1.61, tread, 0.025, 0.025, "#e1e2d7");
    }
    const drop = floor - ground - rise,
      slope = -sign * Math.atan2(drop, stairRun);
    for (const out of [0.37, 1.53])
      add(
        (start + foot) / 2,
        (floor + ground + rise) / 2 - 0.18,
        out,
        Math.hypot(stairRun, drop),
        0.17,
        0.13,
        "#a4aaa1",
        slope,
      );
    for (const out of [0.3, 1.59]) {
      rails.push({
        a: [start, floor + 0.92, out],
        b: [foot, ground + rise + 0.92, out],
      });
      for (const t of [0, 0.5, 1]) {
        const x = start + sign * stairRun * t,
          y = floor + (ground + rise - floor) * t;
        rails.push({ a: [x, y, out], b: [x, y + 0.92, out] });
      }
    }
  }
  const edge = landingDepth + 0.025;
  rails.push({
    a: [center - landingWidth / 2, floor + 0.92, edge],
    b: [center + landingWidth / 2, floor + 0.92, edge],
  });
  for (const offset of [-landingWidth / 2, 0, landingWidth / 2])
    rails.push({
      a: [center + offset, floor, edge],
      b: [center + offset, floor + 0.92, edge],
    });
  return { boxes, rails, flights, entry };
};

/** Observed east-side treatments, fitted to the actual surveyed wall polygons. */
export const eastPanels = (data: NeighborhoodData): EastPanel[] =>
  data.schoolEastFacades.map((source) => {
    if (source.profile === "link-south") {
      const [panel] = courtyardPanels([
        { ...source, courtyard: "east exterior", profile: "link-south" },
      ]);
      panel.openings.forEach((opening) => {
        opening.layout = "four-over-two";
      });
      const entry = eastConnectorEntrance(panel, data);
      const lowerMiddle = panel.openings.findIndex(
        (o) =>
          Math.abs(o.x - entry.center) < 0.01 && o.y < panel.bounds.bottom + 3,
      );
      panel.openings.splice(lowerMiddle, 1, {
        x: entry.center,
        y: entry.floor + entry.height / 2,
        width: entry.width,
        height: entry.height,
        panes: 2,
        transoms: [0.4, 1.05, 2.1],
        recess: entry.recess,
        sill: false,
        omitBottomFrame: true,
      });
      return { ...panel, source };
    }
    const panel = { ...facadePanel(source), source };
    const { left, right, bottom } = panel.bounds;
    const width = right - left;
    if (source.profile === "gym-hall") {
      // Same ten-bay rhythm as the ribbed roof, with opaque lower concrete infill.
      const pitch = width / 10,
        h = 3.95;
      for (let bay = 0; bay < 10; bay++)
        panel.openings.push({
          x: left + (bay + 0.5) * pitch,
          y: bottom + 4.22 + h / 2,
          width: pitch - 0.22,
          height: h,
          panes: 2,
          transoms: [1.4, 3.35],
          sill: false,
        });
      const entry = eastEntrance(panel, data);
      panel.openings.push({
        x: entry.center,
        y: entry.floor + entry.height / 2,
        width: entry.width,
        height: entry.height,
        panes: 2,
        transoms: [1.98],
        sill: false,
      });
    } else if (source.profile === "upper-glazed-gable") {
      // The top edge follows the source roof rake, not a horizontal stock window.
      const topPoints = panel.polygon
        .filter((p) => p[1] > bottom + 5)
        .sort((a, b) => a[0] - b[0]);
      const topAt = (u: number) =>
        topPoints[0][1] +
        ((topPoints[1][1] - topPoints[0][1]) * (u - topPoints[0][0])) /
          (topPoints[1][0] - topPoints[0][0]);
      const l = left + 0.25,
        r = right - 0.25,
        sill = bottom + 6.4;
      const outline: [number, number][] = [
        [l, sill],
        [r, sill],
        [r, topAt(r) - 0.2],
        [l, topAt(l) - 0.2],
      ];
      panel.openings.push({
        x: (l + r) / 2,
        y: (sill + panel.bounds.top) / 2,
        width: r - l,
        height: panel.bounds.top - sill,
        panes: 4,
        outline,
      });
    }
    return panel;
  });
