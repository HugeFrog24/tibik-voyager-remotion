import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
type Point = readonly [number, number, number];

/** Close the DEPTH of real aperture rims. A flat gasket can cover a join in a
 * frontal view while oblique sunlight passes underneath. Bridge actual open
 * shell boundary edges to their glazing plane; no guessed collar depth/width. */
export const glazingApertureReturns = (
  shell: BufferGeometry,
  panes: readonly (readonly Point[])[],
) => {
  const positions = shell.getAttribute("position"),
    edges = new Map<string, { a: Vector3; b: Vector3; count: number }>();
  const key = (p: Vector3) =>
    p
      .toArray()
      .map((x) => Math.round(x / 1e-5))
      .join(",");
  const count = shell.index?.count ?? positions.count;
  for (let i = 0; i < count; i += 3) {
    const p = [0, 1, 2].map((j) =>
      new Vector3().fromBufferAttribute(
        positions,
        shell.index ? shell.index.getX(i + j) : i + j,
      ),
    );
    for (let j = 0; j < 3; j++) {
      const a = p[j],
        b = p[(j + 1) % 3],
        k = [key(a), key(b)].sort().join("|");
      const existing = edges.get(k);
      if (existing) existing.count++;
      else edges.set(k, { a, b, count: 1 });
    }
  }
  const output: number[] = [];
  let segments = 0;
  for (const raw of panes) {
    const pane = raw.map((p) => new Vector3(...p)),
      origin = pane[0],
      normal = pane[1]
        .clone()
        .sub(origin)
        .cross(pane[2].clone().sub(origin))
        .normalize();
    const centre = pane
      .reduce((s, p) => s.add(p), new Vector3())
      .divideScalar(pane.length);
    for (let i = 0; i < pane.length; i++) {
      const start = pane[i],
        end = pane[(i + 1) % pane.length],
        tangent = end.clone().sub(start),
        length = tangent.length();
      tangent.divideScalar(length);
      const inward = normal.clone().cross(tangent);
      if (inward.dot(centre.clone().sub(start)) < 0) inward.negate();
      for (const edge of edges.values()) {
        if (edge.count !== 1) continue;
        const project = (q: Vector3) => {
          const d = q.clone().sub(origin).dot(normal),
            flat = q.clone().addScaledVector(normal, -d),
            u = flat.clone().sub(start).dot(tangent);
          if (
            Math.abs(d) > 0.301 ||
            u < -1e-5 ||
            u > length + 1e-5 ||
            Math.abs(flat.clone().sub(start).dot(inward)) > 1e-5
          )
            return null;
          return { d, flat: flat.addScaledVector(inward, 0.0003) };
        };
        const a = project(edge.a),
          b = project(edge.b);
        if (!a || !b || Math.max(Math.abs(a.d), Math.abs(b.d)) < 1e-5) continue;
        for (const v of [edge.a, edge.b, a.flat, edge.b, b.flat, a.flat])
          output.push(...v.toArray());
        segments++;
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(output, 3));
  geometry.setAttribute(
    "uv",
    new Float32BufferAttribute(new Float32Array((output.length / 3) * 2), 2),
  );
  geometry.computeVertexNormals();
  geometry.userData.apertureReturnSegments = segments;
  return geometry;
};
