import { appendBox } from "./boxLayout.ts";
import type { FacadeBox } from "./sceneTypes.ts";

/** Ribbed floor inserts, aligned with the corridor's longitudinal direction. */
export const guidanceStripLayout = ({
  centerX,
  startZ,
  endZ,
  floorAt,
}: {
  centerX: number;
  startZ: number;
  endZ: number;
  floorAt: (x: number, z: number) => number;
}) => {
  const boxes: FacadeBox[] = [];
  for (let start = startZ; start < endZ; start += 0.6) {
    const length = Math.min(0.6, endZ - start),
      z = start + length / 2;
    if (length <= 0.006) continue;
    appendBox(
      boxes,
      centerX,
      floorAt(centerX, z) + 0.003,
      z,
      0.3,
      0.006,
      length - 0.004,
      "#ddd7b9",
    );
    for (let rib = 0; rib < 12; rib++) {
      const x = centerX + (rib - 5.5) * 0.025;
      appendBox(
        boxes,
        x,
        floorAt(x, z) + 0.0075,
        z,
        0.008,
        0.003,
        length - 0.006,
        "#ebe4c9",
      );
    }
  }
  return boxes;
};
