import { ExtrudeGeometry, Path, Shape } from "three";
import type {
  NeighborhoodBuilding,
  NeighborhoodData,
} from "./neighborhoodData";
import { facadePanel } from "./schoolCourtyardLayout.ts";

export const ZERBSTER_SCREEN = {
  buildingId: "DEST_DESTLIKA0000SG2W",
  sourceWallIndex: 4,
  levels: 10,
  columns: 5,
  sideMargin: 0.72,
  plinth: 1.15,
  topMargin: 0.55,
  joint: 0.065,
  thickness: 0.23,
  glazingRecess: 0.4,
} as const;
export type ScreenPoint = [number, number];

/** Four top/bottom tapered slots and three full-height diamonds, traced by
 * proportions from the supplied panel close-up. No normative sizes asserted. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const zerbsterScreenHoles = (
  width: number,
  height: number,
): ScreenPoint[][] => {
  const holes: ScreenPoint[][] = [];
  const point = (x: number, y: number): ScreenPoint => [
    (x - 0.5) * width,
    (y - 0.5) * height,
  ];
  for (const x of [0.14, 0.38, 0.62, 0.86]) {
    holes.push([
      point(x - 0.057, 0.91),
      point(x + 0.057, 0.91),
      point(x + 0.01, 0.535),
      point(x - 0.01, 0.535),
    ]);
    holes.push([
      point(x - 0.057, 0.09),
      point(x - 0.01, 0.465),
      point(x + 0.01, 0.465),
      point(x + 0.057, 0.09),
    ]);
  }
  for (const x of [0.26, 0.5, 0.74])
    holes.push([
      point(x - 0.01, 0.86),
      point(x + 0.01, 0.86),
      point(x + 0.055, 0.5),
      point(x + 0.01, 0.14),
      point(x - 0.01, 0.14),
      point(x - 0.055, 0.5),
    ]);
  return holes;
};

const rectangle = (x: number, y: number, width: number, height: number) => {
  const s = new Shape();
  s.moveTo(x - width / 2, y - height / 2);
  s.lineTo(x + width / 2, y - height / 2);
  s.lineTo(x + width / 2, y + height / 2);
  s.lineTo(x - width / 2, y + height / 2);
  s.closePath();
  return s;
};

export const zerbsterLayout = (data: NeighborhoodData) => {
  const source = data.zerbsterSouthFacade;
  if (!source) return null;
  const panel = facadePanel(source),
    c = ZERBSTER_SCREEN,
    { left, right, bottom, top } = panel.bounds;
  const pitchX = (right - left - 2 * c.sideMargin) / c.columns,
    pitchY = (top - bottom - c.plinth - c.topMargin) / c.levels;
  const width = pitchX - c.joint,
    height = pitchY - c.joint;
  const cells = Array.from({ length: c.levels }, (_, level) =>
    Array.from({ length: c.columns }, (_, column) => ({
      level,
      column,
      x: left + c.sideMargin + (column + 0.5) * pitchX,
      y: bottom + c.plinth + (level + 0.5) * pitchY,
    })),
  ).flat();
  return { panel, width, height, pitchX, pitchY, cells };
};
export type ZerbsterLayout = NonNullable<ReturnType<typeof zerbsterLayout>>;

export const zerbsterScreenGeometry = (width: number, height: number) => {
  const shape = rectangle(0, 0, width, height);
  for (const polygon of zerbsterScreenHoles(width, height)) {
    const hole = new Path();
    polygon.forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y)));
    hole.closePath();
    shape.holes.push(hole);
  }
  const geometry = new ExtrudeGeometry(shape, {
    depth: ZERBSTER_SCREEN.thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geometry.translate(0, 0, -ZERBSTER_SCREEN.thickness);
  return geometry;
};

export const zerbsterSurroundGeometry = (layout: ZerbsterLayout) => {
  const { panel, cells, width, height } = layout,
    shape = new Shape();
  panel.polygon.forEach(([x, y], i) =>
    i ? shape.lineTo(x, y) : shape.moveTo(x, y),
  );
  shape.closePath();
  for (const cell of cells) {
    const hole = new Path();
    hole.moveTo(cell.x - width / 2, cell.y - height / 2);
    hole.lineTo(cell.x - width / 2, cell.y + height / 2);
    hole.lineTo(cell.x + width / 2, cell.y + height / 2);
    hole.lineTo(cell.x + width / 2, cell.y - height / 2);
    hole.closePath();
    shape.holes.push(hole);
  }
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.3,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -0.3);
  return geometry;
};

/** Remove only the two registered south-face triangles; other faces and roofs stay. */
export const zerbsterContextWallPositions = (
  building: NeighborhoodBuilding,
  data: NeighborhoodData,
) => {
  const source = data.zerbsterSouthFacade;
  if (!source || building.id !== source.buildingId) return building.walls;
  const offsets = new Set(source.sourceTriangleOffsets);
  return building.walls.filter(
    (_, index) => !offsets.has(Math.floor(index / 9) * 9),
  );
};
