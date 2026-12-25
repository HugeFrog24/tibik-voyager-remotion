import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import type { GroundPoint } from "./sceneTypes.ts";

/** Subtract convex footprints from an indexed terrain mesh, interpolating edge
 * heights/UVs on the original triangles. Unaffected triangles keep their indices;
 * the opening also exists in depth/shadow passes without a fragment-only mask. */
export const terrainOpeningGeometry = (
  source: BufferGeometry,
  holes: GroundPoint[][],
) => {
  const geometry = source.clone(),
    attr = source.getAttribute("position"),
    tex = source.getAttribute("uv");
  const positions = Array.from(attr.array),
    uv = Array.from(tex.array),
    indices: number[] = [];
  type Vertex = { p: Vector3; uv: [number, number] };
  const read = (i: number): Vertex => ({
    p: new Vector3().fromBufferAttribute(attr, i),
    uv: [tex.getX(i), tex.getY(i)],
  });
  const clip = (poly: Vertex[], distance: (v: Vertex) => number) => {
    const out: Vertex[] = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length],
        da = distance(a),
        db = distance(b);
      if (da >= -1e-8) out.push(a);
      if (da < 0 !== db < 0) {
        const t = da / (da - db);
        out.push({
          p: a.p.clone().lerp(b.p, t),
          uv: [
            a.uv[0] + (b.uv[0] - a.uv[0]) * t,
            a.uv[1] + (b.uv[1] - a.uv[1]) * t,
          ],
        });
      }
    });
    return out;
  };
  const prepared = holes.map((polygon) => {
    const area = polygon.reduce((sum, a, i) => {
        const b = polygon[(i + 1) % polygon.length];
        return sum + a[0] * b[1] - b[0] * a[1];
      }, 0),
      sign = Math.sign(area);
    return {
      polygon,
      sign,
      x0: Math.min(...polygon.map((p) => p[0])),
      x1: Math.max(...polygon.map((p) => p[0])),
      z0: Math.min(...polygon.map((p) => p[1])),
      z1: Math.max(...polygon.map((p) => p[1])),
    };
  });
  const index = source.getIndex()!;
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)],
      triangle = ids.map(read);
    const xs = triangle.map((v) => v.p.x),
      zs = triangle.map((v) => v.p.z);
    const candidates = prepared.filter(
      (h) =>
        Math.max(...xs) > h.x0 &&
        Math.min(...xs) < h.x1 &&
        Math.max(...zs) > h.z0 &&
        Math.min(...zs) < h.z1,
    );
    if (!candidates.length) {
      indices.push(...ids);
      continue;
    }
    let remaining = [triangle];
    for (const h of candidates) {
      const outside: Vertex[][] = [];
      for (const polygon of remaining) {
        let inside = polygon;
        for (
          let edge = 0;
          edge < h.polygon.length && inside.length >= 3;
          edge++
        ) {
          const a = h.polygon[edge],
            b = h.polygon[(edge + 1) % h.polygon.length];
          const distance = (v: Vertex) =>
            h.sign *
            ((b[0] - a[0]) * (v.p.z - a[1]) - (b[1] - a[1]) * (v.p.x - a[0]));
          const piece = clip(inside, (v) => -distance(v));
          if (piece.length >= 3) outside.push(piece);
          inside = clip(inside, distance);
        }
      }
      remaining = outside;
    }
    for (const poly of remaining)
      for (let k = 1; k < poly.length - 1; k++)
        for (const v of [poly[0], poly[k], poly[k + 1]]) {
          indices.push(positions.length / 3);
          positions.push(...v.p.toArray());
          uv.push(...v.uv);
        }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  // Source terrain already has normals. Its cloned buffer is too short after
  // boundary vertices are appended; force Three to allocate the new size.
  geometry.deleteAttribute("normal");
  geometry.computeVertexNormals();
  return geometry;
};
