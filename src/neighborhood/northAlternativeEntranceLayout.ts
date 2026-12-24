import { boxAdder } from "./boxLayout.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import { terrainSurfaceHeight } from "./neighborhoodData.ts";
import { facadePanel } from "./schoolCourtyardLayout.ts";
import type { FacadeBox } from "./sceneTypes.ts";
import { SCHOOL_GLASS_DOOR_HANDLE_COLOR } from "./schoolDoorHardware.ts";

/** Surveyed vestibule; door divisions and three shallow steps interpreted from July 2022. */
export const northAlternativeEntranceLayout = (data: NeighborhoodData) => {
  const panel = facadePanel(data.schoolAlternativeEntrance);
  const { left, right, top } = panel.bounds,
    center = (left + right) / 2;
  const width = right - left - 0.46,
    floor = 8.67,
    doorHeight = 2.1;
  panel.openings.push({
    x: center,
    y: floor + doorHeight / 2,
    width,
    height: doorHeight,
    panes: 4,
    sill: false,
    recess: 0.14,
    transoms: [0.72],
  });
  panel.openings.push({
    x: center,
    y: 11.42,
    width,
    height: 0.98,
    panes: 2,
    sill: false,
    recess: 0.14,
    transoms: [],
  });
  const boxes: FacadeBox[] = [];
  const add = boxAdder(boxes);
  // Two paired active leaves have the distinctive red pulls.
  for (const x of [center - width / 4 + 0.06, center + width / 4 + 0.06]) {
    add(
      x,
      floor + 1.0,
      0.035,
      0.032,
      0.27,
      0.034,
      SCHOOL_GLASS_DOOR_HANDLE_COLOR,
    );
    for (const dy of [-0.135, 0.135])
      add(
        x,
        floor + 1 + dy,
        -0.015,
        0.035,
        0.027,
        0.12,
        SCHOOL_GLASS_DOOR_HANDLE_COLOR,
      );
  }
  add(center, top - 0.045, 0.12, right - left + 0.12, 0.12, 0.48, "#a5aaa1");
  const world = (u: number, out: number) =>
    panel.origin
      .clone()
      .addScaledVector(panel.tangent, u)
      .addScaledVector(panel.normal, out);
  const basePoint = world(center, 1.48),
    base = terrainSurfaceHeight(data, basePoint.x, basePoint.z) + 0.025;
  const rise = (floor - base) / 3;
  add(center, floor - 0.05, 0.26, width + 0.16, 0.1, 0.64, "#b9bdb2");
  for (let i = 0; i < 3; i++) {
    const level = floor - i * rise,
      out = 0.58 + (i + 0.5) * 0.3;
    add(
      center,
      (level + base - 0.04) / 2,
      out,
      width + 0.24,
      level - base + 0.04,
      0.3,
      "#b8bbb0",
    );
    add(
      center,
      level + 0.003,
      out + 0.138,
      width + 0.24,
      0.012,
      0.024,
      "#d7d9cd",
    );
    // Visible slab joints across the treads.
    for (let j = 1; j < 7; j++)
      add(
        center - width / 2 + (j * width) / 7,
        level + 0.008,
        out,
        0.006,
        0.003,
        0.29,
        "#8e9289",
      );
  }
  return { panel, boxes, floor, base, rise };
};
