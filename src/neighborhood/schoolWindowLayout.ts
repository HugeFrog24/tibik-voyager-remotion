import { appendBox } from "./boxLayout.ts";
import type { CourtyardOpening } from "./facadeTypes.ts";
import { fourOverTwoLights } from "./schoolCourtyardLayout.ts";
import type { FacadeBox } from "./sceneTypes.ts";

/** Shared exterior/interior joinery, in source facade coordinates. Depth zero
 * is the surveyed outer wall plane; negative depth goes into the building. */
export const schoolWindowJoinery = (
  opening: CourtyardOpening,
  index: number,
  sourceWallIndex: number,
) => {
  const { x, y, width: w, height: h, panes } = opening;
  const frames: FacadeBox[] = [],
    glass: FacadeBox[] = [],
    details: FacadeBox[] = [];
  const add = appendBox;
  const recess = opening.recess ?? 0.095;
  const frameZ = opening.recess === undefined ? -0.003 : -recess / 2 + 0.03;
  const frameDepth = opening.recess === undefined ? 0.15 : recess + 0.06;
  for (const side of [-1, 1]) {
    add(
      frames,
      x + side * (w / 2 - 0.027),
      y,
      frameZ,
      0.055,
      h + 0.02,
      frameDepth,
      "#e4e6df",
    );
    if (side === 1 || !opening.omitBottomFrame)
      add(
        frames,
        x,
        y + side * (h / 2 - 0.027),
        frameZ,
        w,
        0.055,
        frameDepth,
        "#e4e6df",
      );
  }
  if (opening.sill !== false)
    add(details, x, y - h / 2 - 0.04, 0.045, w + 0.12, 0.085, 0.29, "#c2cac4");
  if (opening.layout === "four-over-two") {
    const { lights, split } = fourOverTwoLights(opening),
      upperHeight = y + h / 2 - split;
    add(frames, x, y, frameZ, 0.075, h, frameDepth, "#e3e6df");
    add(frames, x, split, frameZ, w, 0.065, frameDepth, "#e3e6df");
    for (const sign of [-1, 1])
      add(
        frames,
        x + (sign * w) / 4,
        split + upperHeight / 2,
        frameZ,
        0.055,
        upperHeight,
        frameDepth,
        "#e1e5de",
      );
    lights.forEach((light, i) => {
      const lw = light.width - 0.085,
        lh = light.height - 0.075;
      add(
        glass,
        light.x,
        light.y,
        -recess,
        lw,
        lh,
        0.035,
        (i + index) % 4 === 0 ? "#82969a" : "#536d78",
      );
      for (const sign of [-1, 1]) {
        add(
          frames,
          light.x + sign * (lw / 2 + 0.009),
          light.y,
          frameZ + 0.025,
          0.022,
          lh + 0.044,
          0.055,
          "#d3dcd4",
        );
        add(
          frames,
          light.x,
          light.y + sign * (lh / 2 + 0.009),
          frameZ + 0.025,
          lw,
          0.022,
          0.055,
          "#d3dcd4",
        );
      }
    });
  } else {
    const fractions =
      opening.paneFractions ?? Array.from({ length: panes }, () => 1 / panes);
    let paneLeft = x - w / 2;
    for (let pane = 0; pane < panes; pane++) {
      const paneWidth = w * fractions[pane],
        px = paneLeft + paneWidth / 2;
      const tint = (pane * 11 + index * 7 + sourceWallIndex) % 17;
      add(
        glass,
        px,
        y,
        -recess,
        paneWidth - 0.065,
        h - 0.09,
        0.035,
        tint < 2 ? "#9baeb0" : tint < 8 ? "#677e88" : "#4b6470",
      );
      if (pane)
        add(frames, paneLeft, y, frameZ, 0.045, h, frameDepth, "#e0e4dd");
      paneLeft += paneWidth;
    }
    for (const offset of opening.transoms ?? (h > 1.3 ? [h - 0.37] : []))
      add(
        frames,
        x,
        y - h / 2 + offset,
        frameZ,
        w,
        0.04,
        frameDepth,
        "#dce2dc",
      );
  }
  return { frames, glass, details };
};
