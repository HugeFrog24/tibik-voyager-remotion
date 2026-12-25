import { Vector2, Vector3 } from "three";
import { glazingPanelGeometry } from "./glazingGeometry.ts";
type Point = [number, number, number];

/** Flush, constant-width mitred band outside a planar pane. Unlike a spline
 * tube this cannot bow across glass corners or form a round raised bead. */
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
  return glazingPanelGeometry(outer.map(world), [points.map(world)]);
};
