import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";
import type { FacadeBox } from "./sceneTypes.ts";

export const WEST_PLANTERS = [
  {
    id: "red brick Blumenkasten",
    center: [-31.31, -9.79] as GroundPoint,
    length: 3.4,
    width: 1.3,
    height: 0.6,
    yaw: -0.55,
  },
  {
    id: "raised planting platform",
    center: [-28.45, -5.55] as GroundPoint,
    length: 2.2,
    width: 1.1,
    height: 0.4,
    yaw: -0.55,
  },
];
export const WEST_HEDGE = {
  start: [-36.1, 3.6] as GroundPoint,
  end: [-58.0, 2.65] as GroundPoint,
  height: 1.0,
  width: 0.72,
};

export const planterPoint = (
  planter: (typeof WEST_PLANTERS)[number],
  x: number,
  z: number,
): GroundPoint => {
  const c = Math.cos(planter.yaw),
    s = Math.sin(planter.yaw);
  return [planter.center[0] + x * c + z * s, planter.center[1] - x * s + z * c];
};

export const westGardenPlanters = (data: NeighborhoodData) =>
  WEST_PLANTERS.map((planter, index) => {
    const corners = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([x, z]) =>
      planterPoint(planter, (x * planter.length) / 2, (z * planter.width) / 2),
    );
    const base =
      Math.min(...corners.map(([x, z]) => terrainSurfaceHeight(data, x, z))) -
      0.02;
    const top = terrainSurfaceHeight(data, ...planter.center) + planter.height;
    const bricks: (FacadeBox & { rotationY: number })[] = [],
      backing: (FacadeBox & { rotationY: number })[] = [],
      caps: (FacadeBox & { rotationY: number })[] = [];
    const add = (
      list: typeof bricks,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
    ) => {
      const [px, pz] = planterPoint(planter, x, z);
      list.push({
        position: [px, y, pz],
        scale: [w, h, d],
        rotationY: planter.yaw,
        color,
      });
    };
    const courses = Math.round(planter.height / 0.085),
      courseHeight = (top - base) / courses,
      thickness = 0.17;
    for (const sign of [-1, 1]) {
      add(
        backing,
        0,
        (base + top) / 2,
        sign * (planter.width / 2 - thickness / 2),
        planter.length,
        top - base,
        thickness,
        "#aaa58e",
      );
      add(
        backing,
        sign * (planter.length / 2 - thickness / 2),
        (base + top) / 2,
        0,
        thickness,
        top - base,
        planter.width - 2 * thickness,
        "#aaa58e",
      );
      add(
        caps,
        0,
        top + 0.025,
        sign * (planter.width / 2 - thickness / 2),
        planter.length + 0.04,
        0.05,
        thickness + 0.04,
        "#b4ab96",
      );
      add(
        caps,
        sign * (planter.length / 2 - thickness / 2),
        top + 0.025,
        0,
        thickness + 0.04,
        0.05,
        planter.width - 2 * thickness,
        "#b4ab96",
      );
    }
    for (let row = 0; row < courses; row++) {
      const y = base + (row + 0.5) * courseHeight,
        shift = row % 2 ? 0.125 : 0;
      for (
        let start = -planter.length / 2 - shift;
        start < planter.length / 2;
        start += 0.25
      ) {
        const a = Math.max(start, -planter.length / 2),
          b = Math.min(start + 0.25, planter.length / 2);
        if (b - a < 0.035) continue;
        for (const sign of [-1, 1])
          add(
            bricks,
            (a + b) / 2,
            y,
            sign * (planter.width / 2 - 0.025),
            b - a - 0.008,
            courseHeight - 0.01,
            0.06,
            (row + Math.round(start * 8) + index) % 3 === 0
              ? "#a5684d"
              : "#93553d",
          );
      }
      const endCount = Math.max(
        1,
        Math.round((planter.width - 2 * thickness) / 0.25),
      );
      for (let i = 0; i < endCount; i++) {
        const start =
          -planter.width / 2 +
          thickness +
          (i * (planter.width - 2 * thickness)) / endCount;
        const end =
          -planter.width / 2 +
          thickness +
          ((i + 1) * (planter.width - 2 * thickness)) / endCount;
        for (const sign of [-1, 1])
          add(
            bricks,
            sign * (planter.length / 2 - 0.025),
            y,
            (start + end) / 2,
            0.06,
            courseHeight - 0.01,
            end - start - 0.008,
            "#995d42",
          );
      }
    }
    return { ...planter, base, top, corners, bricks, backing, caps };
  });
