import { ExtrudeGeometry, Path, Shape } from "three";

/** Preserve source outline order and rectangular-hole winding across facades. */
export const facadeOutlineShape = (polygon: readonly [number, number][]) => {
  const shape = new Shape();
  polygon.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
};

export const rectangularOpeningPath = ({
  x,
  y,
  width,
  height,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
}) => {
  const hole = new Path(),
    l = x - width / 2,
    r = x + width / 2,
    b = y - height / 2,
    t = y + height / 2;
  hole.moveTo(l, b);
  hole.lineTo(l, t);
  hole.lineTo(r, t);
  hole.lineTo(r, b);
  hole.closePath();
  return hole;
};

/** One source-outline wall with true rectangular apertures and inward depth. */
export const facadeWallGeometry = (
  polygon: readonly [number, number][],
  openings: readonly { x: number; y: number; width: number; height: number }[],
  depth: number,
) => {
  const shape = facadeOutlineShape(polygon);
  for (const opening of openings) shape.holes.push(rectangularOpeningPath(opening));
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth);
  return geometry;
};
