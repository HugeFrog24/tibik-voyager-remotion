import {
  BufferGeometry,
  Float32BufferAttribute,
  ShapeUtils,
  Vector2,
} from "three";
import { CROW_WING_OUTLINE, crowWingPoint } from "./crowLayout.ts";

/** Interior vertices carry true elbow/feather curvature through the depth and
 * shadow mesh as well as the visible silhouette. */
export const createCrowWing = (side: number) => {
  const shape = CROW_WING_OUTLINE.map(([r, z]) => new Vector2(r, z)),
    triangles = ShapeUtils.triangulateShape(shape, []),
    rest: [number, number][] = [],
    indices: number[] = [],
    lookup = new Map<string, number>();
  const vertex = (p: Vector2) => {
    const key = `${p.x.toFixed(7)}:${p.y.toFixed(7)}`;
    let i = lookup.get(key);
    if (i === undefined) {
      i = rest.length;
      rest.push([p.x, p.y]);
      lookup.set(key, i);
    }
    return i;
  };
  const split = (a: Vector2, b: Vector2, c: Vector2, depth: number) => {
    if (depth === 0) {
      const t = [vertex(a), vertex(b), vertex(c)];
      indices.push(...(side < 0 ? [t[0], t[2], t[1]] : t));
      return;
    }
    const ab = a.clone().add(b).multiplyScalar(0.5),
      bc = b.clone().add(c).multiplyScalar(0.5),
      ca = c.clone().add(a).multiplyScalar(0.5);
    split(a, ab, ca, depth - 1);
    split(ab, b, bc, depth - 1);
    split(ca, bc, c, depth - 1);
    split(ab, bc, ca, depth - 1);
  };
  triangles.forEach(([a, b, c]) => split(shape[a], shape[b], shape[c], 3));
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(new Float32Array(rest.length * 3), 3),
  );
  geometry.setIndex(indices);
  return { side, geometry, rest };
};
export const poseCrowWing = (
  wing: ReturnType<typeof createCrowWing>,
  seconds: number,
  phase = 0,
  wingbeat = 3.1,
) => {
  const p = wing.geometry.attributes.position;
  wing.rest.forEach(([r, z], i) => {
    const a = crowWingPoint(r, z, wing.side, seconds, phase, wingbeat);
    p.setXYZ(i, a.x, a.y, a.z);
  });
  p.needsUpdate = true;
  wing.geometry.computeVertexNormals();
  wing.geometry.computeBoundingSphere();
};
