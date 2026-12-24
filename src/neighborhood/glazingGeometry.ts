import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Path,
  Plane,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
} from "three";

type Point = [number, number, number];
/** Planar trim/skin with genuine holes; preserves the panel's original plane. */
export const glazingPanelGeometry = (
  points: Point[],
  holes: Point[][] = [],
) => {
  const origin = new Vector3(...points[0]),
    u = new Vector3(...points[1]).sub(origin).normalize();
  const n = u
      .clone()
      .cross(new Vector3(...points[2]).sub(origin))
      .normalize(),
    v = n.clone().cross(u);
  const project = (p: Point) => {
    const d = new Vector3(...p).sub(origin);
    return new Vector2(d.dot(u), d.dot(v));
  };
  const shape = new Shape(points.map(project));
  shape.holes = holes.map((hole) => new Path(hole.map(project)));
  const geometry = new ShapeGeometry(shape);
  return geometry.applyMatrix4(
    new Matrix4().makeBasis(u, v, n).setPosition(origin),
  );
};

/** Convex prism around a window, used to remove backing metal from the van skin. */
const glazingCutPlanes = (points: Point[], halfDepth = 0.3) => {
  const p = points.map((p) => new Vector3(...p)),
    origin = p[0];
  const normal = p[1]
    .clone()
    .sub(origin)
    .cross(p[2].clone().sub(origin))
    .normalize();
  const center = p
    .reduce((c, q) => c.add(q), new Vector3())
    .multiplyScalar(1 / p.length);
  return [
    ...p.map((a, i) => {
      const b = p[(i + 1) % p.length];
      const plane = new Plane().setFromCoplanarPoints(
        a,
        b,
        a.clone().add(normal),
      );
      if (plane.distanceToPoint(center) < 0) plane.negate();
      return plane;
    }),
    new Plane().setFromNormalAndCoplanarPoint(
      normal,
      origin.clone().addScaledVector(normal, -halfDepth),
    ),
    new Plane().setFromNormalAndCoplanarPoint(
      normal.clone().negate(),
      origin.clone().addScaledVector(normal, halfDepth),
    ),
  ];
};
type Vertex = { p: Vector3; n: Vector3; uv: Vector2 };
const clip = (polygon: Vertex[], plane: Plane, sign: number) => {
  const result: Vertex[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i],
      b = polygon[(i + 1) % polygon.length];
    const da = sign * plane.distanceToPoint(a.p),
      db = sign * plane.distanceToPoint(b.p);
    const insideA = da >= -1e-8,
      insideB = db >= -1e-8;
    if (insideA) result.push(a);
    if (insideA !== insideB) {
      const t = da / (da - db);
      result.push({
        p: a.p.clone().lerp(b.p, t),
        n: a.n.clone().lerp(b.n, t).normalize(),
        uv: a.uv.clone().lerp(b.uv, t),
      });
    }
  }
  return result;
};
/** Subtract convex apertures from triangles, retaining interpolated normals/UVs.
 * This removes the opaque skin only; existing gaskets/trim surround each opening.
 */
export const removeGlazingBacking = (
  source: BufferGeometry,
  windows: Point[][],
) => {
  const p = source.getAttribute("position"),
    n = source.getAttribute("normal"),
    uv = source.getAttribute("uv");
  const cutters = windows.map((points) => glazingCutPlanes(points));
  const positions: number[] = [],
    normals: number[] = [],
    uvs: number[] = [];
  const count = source.index?.count ?? p.count;
  for (let i = 0; i < count; i += 3) {
    let polygons: Vertex[][] = [
      [0, 1, 2].map((j) => {
        const k = source.index?.getX(i + j) ?? i + j;
        return {
          p: new Vector3().fromBufferAttribute(p, k),
          n: new Vector3().fromBufferAttribute(n, k),
          uv: uv ? new Vector2(uv.getX(k), uv.getY(k)) : new Vector2(),
        };
      }),
    ];
    for (const planes of cutters) {
      const remainder: Vertex[][] = [];
      for (const polygon of polygons) {
        let interior = polygon;
        for (const plane of planes) {
          if (interior.length < 3) break;
          const exterior = clip(interior, plane, -1);
          if (exterior.length >= 3) remainder.push(exterior);
          interior = clip(interior, plane, 1);
        }
      }
      polygons = remainder;
    }
    for (const polygon of polygons)
      for (let j = 1; j < polygon.length - 1; j++) {
        const triangle = [polygon[0], polygon[j], polygon[j + 1]];
        if (
          triangle[1].p
            .clone()
            .sub(triangle[0].p)
            .cross(triangle[2].p.clone().sub(triangle[0].p))
            .lengthSq() < 1e-16
        )
          continue;
        triangle.forEach((v) => {
          positions.push(...v.p.toArray());
          normals.push(...v.n.toArray());
          uvs.push(...v.uv.toArray());
        });
      }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  return geometry;
};
