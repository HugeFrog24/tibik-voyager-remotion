import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector2,
  Vector3,
} from "three";
import { glazingPanelGeometry } from "./glazingGeometry.ts";
type Point = [number, number, number];

/** Flush mitred band with a 0.3mm glass grip; its outer width stays unchanged.
 * The small inward lap seals Float32 edge ties without a bowed/round bead. */
export const vehicleWindowGasket = (
  pane: Point[],
  width = 0.008,
  lift = 0.0015,
) => {
  const origin = new Vector3(...pane[0]),
    u = new Vector3(...pane[1]).sub(origin).normalize();
  const normal = u
    .clone()
    .cross(new Vector3(...pane[2]).sub(origin))
    .normalize();
  const center = pane
    .reduce((s, p) => s.add(new Vector3(...p)), new Vector3())
    .multiplyScalar(1 / pane.length);
  if (normal.dot(center) < 0) normal.negate();
  const v = normal.clone().cross(u);
  const points = pane.map((p) => {
    const d = new Vector3(...p).sub(origin);
    return new Vector2(d.dot(u), d.dot(v));
  });
  const area = points.reduce(
    (s, p, i) =>
      s +
      p.x * points[(i + 1) % points.length].y -
      p.y * points[(i + 1) % points.length].x,
    0,
  );
  const edges = points.map((p, i) => {
    const d = points[(i + 1) % points.length].clone().sub(p).normalize();
    return new Vector2(d.y, -d.x).multiplyScalar(Math.sign(area));
  });
  const outer = points.flatMap((p, i) => {
    const a = edges[(i + points.length - 1) % points.length],
      b = edges[i];
    const mitre = a
      .clone()
      .add(b)
      .multiplyScalar(width / (1 + a.dot(b)));
    // Clip acute corner spikes to a bevel instead of an oversized needle.
    if (mitre.length() > 2 * width)
      return [
        p.clone().addScaledVector(a, width),
        p.clone().addScaledVector(b, width),
      ];
    return [p.clone().add(mitre)];
  });
  const world = (p: Vector2): Point =>
    origin
      .clone()
      .addScaledVector(u, p.x)
      .addScaledVector(v, p.y)
      .addScaledVector(normal, lift)
      .toArray() as Point;
  const inner = points.map((p, i) => {
    const a = edges[(i + points.length - 1) % points.length],
      b = edges[i],
      grip = a
        .clone()
        .add(b)
        .multiplyScalar(-0.0003 / (1 + a.dot(b)));
    if (grip.length() > 0.0006) grip.setLength(0.0006);
    return p.clone().add(grip);
  });
  const top = glazingPanelGeometry(outer.map(world), [inner.map(world)]);
  // A planar band alone floats 1.5 mm above the pane/metal join. Close its
  // underside and both rims, preserving the original flat top and outer width.
  // The 0.3 mm embed overlaps the pane/metal rather than relying on edge ties.
  const source = top.index ? top.toNonIndexed() : top;
  const position = source.getAttribute("position");
  const boundaryEdges = new Map<
    string,
    { a: Vector3; b: Vector3; count: number }
  >();
  const output: number[] = [];
  const key = (p: Vector3) =>
    p
      .toArray()
      .map((n) => Math.round(n / 1e-7))
      .join(",");
  const lower = (p: Vector3) =>
    p.clone().addScaledVector(normal, -(lift + 0.0003));
  for (let i = 0; i < position.count; i += 3) {
    const points = [0, 1, 2].map((j) =>
      new Vector3().fromBufferAttribute(position, i + j),
    );
    for (const p of points) output.push(...p.toArray());
    for (const p of [...points].reverse()) output.push(...lower(p).toArray());
    for (let j = 0; j < 3; j++) {
      const a = points[j],
        b = points[(j + 1) % 3],
        k = [key(a), key(b)].sort().join("|");
      const prior = boundaryEdges.get(k);
      if (prior) prior.count++;
      else boundaryEdges.set(k, { a, b, count: 1 });
    }
  }
  for (const { a, b, count } of boundaryEdges.values())
    if (count === 1) {
      for (const p of [a, lower(a), b, b, lower(a), lower(b)])
        output.push(...p.toArray());
    }
  const closed = new BufferGeometry();
  closed.setAttribute("position", new Float32BufferAttribute(output, 3));
  closed.setAttribute(
    "uv",
    new Float32BufferAttribute(new Float32Array((output.length / 3) * 2), 2),
  );
  closed.computeVertexNormals();
  if (source !== top) source.dispose();
  top.dispose();
  return closed;
};
