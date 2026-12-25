import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { PlayBox } from "./schoolPlaygroundLayout.ts";

/** Timber slats on a dark frame, north-south long axis and east-facing seat. */
export const eastFacingOutdoorBench = (
  data: NeighborhoodData,
  center: readonly [number, number],
  length = 1.8,
  yaw = 0,
) => {
  const [x, z] = center,
    y = terrainSurfaceHeight(data, x, z),
    wood = "#8e7351",
    metal = "#46524c",
    boxes: PlayBox[] = [];
  const world = (px: number, pz: number): [number, number] => [
    x + (px - x) * Math.cos(yaw) + (pz - z) * Math.sin(yaw),
    z - (px - x) * Math.sin(yaw) + (pz - z) * Math.cos(yaw),
  ];
  const box = (
    position: [number, number, number],
    scale: [number, number, number],
    color: string,
  ) =>
    boxes.push({
      position: [world(position[0], position[2])[0], position[1], world(position[0], position[2])[1]],
      scale,
      rotationY: yaw,
      color,
      material: color === wood ? "wood" : "paint",
    });
  for (let i = 0; i < 4; i++)
    box([x - 0.18 + i * 0.12, y + 0.45, z], [0.105, 0.055, length], wood);
  for (let i = 0; i < 3; i++)
    box([x - 0.27, y + 0.64 + i * 0.115, z], [0.055, 0.098, length], wood);
  for (const dz of [-0.65, 0.65]) {
    for (const dx of [-0.17, 0.17]) {
      const floor = terrainSurfaceHeight(data, ...world(x + dx, z + dz)),
        height = y + 0.425 - floor;
      box([x + dx, floor + height / 2, z + dz], [0.055, height, 0.055], metal);
    }
    box([x, y + 0.395, z + dz], [0.5, 0.055, 0.055], metal);
    box([x - 0.28, y + 0.46, z + dz], [0.045, 0.9, 0.045], metal);
  }
  return { boxes, center: [x, y, z] as [number, number, number] };
};
