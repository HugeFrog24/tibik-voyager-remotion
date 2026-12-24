import { boxAdder, appendBox } from "./boxLayout.ts";
import type { FacadePanel, CourtyardOpening } from "./facadeTypes.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { FacadeBox } from "./sceneTypes.ts";

export type GroundLevelEntrance = {
  center: number;
  floor: number;
  width: number;
  height: number;
  recess: number;
};

// Shared west/south joinery, interpreted from the user's west entrance photograph.
/** @internal Test/build inspection API; retained outside the render graph. */
export const SCHOOL_ENTRANCE = {
  height: 2.4,
  recess: 0.12,
  doorTop: 2.1,
  leafRail: 0.78,
  paneFractions: [0.28, 0.22, 0.22, 0.28],
};

export const groundLevelEntrance = (
  panel: FacadePanel,
  data: NeighborhoodData,
  center: number,
  width: number,
): GroundLevelEntrance => {
  const p = panel.origin
    .clone()
    .addScaledVector(panel.tangent, center)
    .addScaledVector(panel.normal, -SCHOOL_ENTRANCE.recess);
  return {
    center,
    floor: terrainSurfaceHeight(data, p.x, p.z) + 0.003,
    width,
    height: SCHOOL_ENTRANCE.height,
    recess: SCHOOL_ENTRANCE.recess,
  };
};

export const schoolEntranceOpening = (
  entry: GroundLevelEntrance,
): CourtyardOpening => ({
  x: entry.center,
  y: entry.floor + entry.height / 2,
  width: entry.width,
  height: entry.height,
  panes: 4,
  paneFractions: SCHOOL_ENTRANCE.paneFractions,
  transoms: [SCHOOL_ENTRANCE.doorTop],
  layout: "entrance-three-over-four",
  recess: entry.recess,
  sill: false,
  omitBottomFrame: true,
});

export type EntranceLight = {
  x: number;
  y: number;
  width: number;
  height: number;
  role: "transom" | "sidelight" | "leaf-upper" | "leaf-lower";
};
/** User sketch: three top lights; four lower bays. No center mullion in the
 * wide middle transom and no leaf cross-rail through either fixed sidelight. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const schoolEntranceLights = (
  entry: GroundLevelEntrance,
): EntranceLight[] => {
  const { center: x, floor, width: w, height: h } = entry,
    doorTop = Math.min(SCHOOL_ENTRANCE.doorTop, h - 0.2);
  const leaf = w * SCHOOL_ENTRANCE.paneFractions[1],
    side = w * SCHOOL_ENTRANCE.paneFractions[0];
  const lights: EntranceLight[] = [];
  for (const sign of [-1, 1]) {
    lights.push({
      x: x + sign * (leaf + side / 2),
      y: floor + (h + doorTop) / 2,
      width: side,
      height: h - doorTop,
      role: "transom",
    });
    lights.push({
      x: x + sign * (leaf + side / 2),
      y: floor + doorTop / 2,
      width: side,
      height: doorTop,
      role: "sidelight",
    });
    lights.push({
      x: x + (sign * leaf) / 2,
      y: floor + SCHOOL_ENTRANCE.leafRail / 2,
      width: leaf,
      height: SCHOOL_ENTRANCE.leafRail,
      role: "leaf-lower",
    });
    lights.push({
      x: x + (sign * leaf) / 2,
      y: floor + (doorTop + SCHOOL_ENTRANCE.leafRail) / 2,
      width: leaf,
      height: doorTop - SCHOOL_ENTRANCE.leafRail,
      role: "leaf-upper",
    });
  }
  lights.push({
    x,
    y: floor + (h + doorTop) / 2,
    width: leaf * 2,
    height: h - doorTop,
    role: "transom",
  });
  return lights;
};

export const schoolEntranceJoinery = (entry: GroundLevelEntrance) => {
  const frames: FacadeBox[] = [],
    glass: FacadeBox[] = [];
  const { center: x, floor, width: w, height: h, recess } = entry;
  const add = appendBox;
  const frameZ = -recess / 2 + 0.03,
    depth = recess + 0.06,
    leaf = w * SCHOOL_ENTRANCE.paneFractions[1];
  const top = floor + SCHOOL_ENTRANCE.doorTop;
  for (const sign of [-1, 1]) {
    add(
      frames,
      x + sign * (w / 2 - 0.03),
      floor + h / 2,
      frameZ,
      0.06,
      h,
      depth,
      "#e4e6df",
    );
    add(
      frames,
      x + sign * leaf,
      floor + h / 2,
      frameZ,
      0.06,
      h,
      depth,
      "#e4e6df",
    );
  }
  add(frames, x, floor + h - 0.03, frameZ, w, 0.06, depth, "#e4e6df");
  add(frames, x, top, frameZ, w, 0.065, depth, "#e4e6df");
  // The door meeting stiles stop at the transom; sidelights remain uninterrupted.
  add(
    frames,
    x,
    floor + SCHOOL_ENTRANCE.doorTop / 2,
    frameZ,
    0.05,
    SCHOOL_ENTRANCE.doorTop,
    depth,
    "#e4e6df",
  );
  for (const sign of [-1, 1])
    add(
      frames,
      x + (sign * leaf) / 2,
      floor + SCHOOL_ENTRANCE.leafRail,
      frameZ,
      leaf,
      0.055,
      depth,
      "#e4e6df",
    );
  for (const light of schoolEntranceLights(entry)) {
    const lw = light.width - 0.095,
      lh = light.height - 0.095;
    add(glass, light.x, light.y, -recess, lw, lh, 0.035, "#6d8388");
    // Narrow inset leaf/fixed-light rebates, rather than extra bars across glass.
    for (const sign of [-1, 1]) {
      add(
        frames,
        light.x + sign * (lw / 2 + 0.012),
        light.y,
        -recess + 0.04,
        0.023,
        lh + 0.046,
        0.07,
        "#d6ddd5",
      );
      add(
        frames,
        light.x,
        light.y + sign * (lh / 2 + 0.012),
        -recess + 0.04,
        lw,
        0.023,
        0.07,
        "#d6ddd5",
      );
    }
  }
  return { frames, glass };
};

export const schoolEntranceDetails = (
  entry: GroundLevelEntrance,
): FacadeBox[] => {
  const boxes: FacadeBox[] = [];
  const add = boxAdder(boxes);
  const { center, floor, width, recess } = entry,
    leafWidth = width * SCHOOL_ENTRANCE.paneFractions[1],
    face = -recess + 0.032;
  for (const sign of [-1, 1]) {
    // Leaf hardware stays on the stiles; lower fields are glass in the sketch.
    for (const y of [0.38, 1.0, 1.79])
      add(
        center + sign * leafWidth,
        floor + y,
        face + 0.022,
        0.045,
        0.1,
        0.04,
        "#a6b0a8",
      );
    add(
      center + (sign * leafWidth) / 2,
      floor + 2.05,
      face + 0.03,
      0.24,
      0.035,
      0.055,
      "#a9b5b1",
    );
  }
  // A thin flush metal strip only. The approach remains the continuous terrain/paving.
  add(center, floor - 0.002, -recess + 0.035, width, 0.004, 0.16, "#aab5ae");
  return boxes;
};
