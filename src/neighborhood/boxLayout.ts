import type { FacadeBox } from "./sceneTypes.ts";
/** Append a plain cuboid without changing coordinate order, dimensions or color. */
export const appendBox = (
  list: FacadeBox[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
) => list.push({ position: [x, y, z], scale: [w, h, d], color });
export const boxAdder =
  (list: FacadeBox[]) =>
  (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) =>
    appendBox(list, x, y, z, w, h, d, color);
