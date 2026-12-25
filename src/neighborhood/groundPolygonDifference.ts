import { ShapeUtils, Vector2 } from "three";
import type { GroundPoint } from "./sceneTypes.ts";

const cross = (a: GroundPoint, b: GroundPoint, p: GroundPoint) =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const half = (
  polygon: GroundPoint[],
  a: GroundPoint,
  b: GroundPoint,
  orientation: number,
  inside: boolean,
) => {
  const out: GroundPoint[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i],
      q = polygon[(i + 1) % polygon.length],
      dp = orientation * cross(a, b, p),
      dq = orientation * cross(a, b, q);
    if (inside ? dp >= -1e-8 : dp <= 1e-8) out.push(p);
    if (dp > 0 !== dq > 0) {
      const t = dp / (dp - dq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
};
const area = (polygon: GroundPoint[]) =>
  Math.abs(
    polygon.reduce((s, p, i) => {
      const q = polygon[(i + 1) % polygon.length];
      return s + p[0] * q[1] - q[0] * p[1];
    }, 0),
  ) / 2;
const bounds = (p: GroundPoint[]) => [
  Math.min(...p.map((p) => p[0])),
  Math.min(...p.map((p) => p[1])),
  Math.max(...p.map((p) => p[0])),
  Math.max(...p.map((p) => p[1])),
];
export const groundTriangles = (p: GroundPoint[]): GroundPoint[][] =>
  ShapeUtils.triangulateShape(
    p.map((p) => new Vector2(...p)),
    [],
  ).map((t) => t.map((i) => p[i]));
export const subtractGroundPolygon = (
  subject: GroundPoint[],
  obstacle: GroundPoint[],
) => {
  const a = bounds(subject),
    b = bounds(obstacle);
  if (a[2] <= b[0] || a[0] >= b[2] || a[3] <= b[1] || a[1] >= b[3])
    return [subject];
  const orientation =
    cross(obstacle[0], obstacle[1], obstacle[2]) >= 0 ? 1 : -1;
  const result: GroundPoint[][] = [];
  let remaining = subject;
  for (let i = 0; i < obstacle.length && remaining.length >= 3; i++) {
    const p = obstacle[i],
      q = obstacle[(i + 1) % obstacle.length],
      outside = half(remaining, p, q, orientation, false);
    if (outside.length >= 3 && area(outside) > 1e-6) result.push(outside);
    remaining = half(remaining, p, q, orientation, true);
  }
  return result;
};

/** Preserve subject boundaries while subtracting triangulated non-convex obstacles. */
export const groundPolygonRemainder = (
  subjects: GroundPoint[][],
  obstacles: GroundPoint[][],
) => {
  let result = subjects.flatMap(groundTriangles);
  for (const obstacle of obstacles.flatMap(groundTriangles))
    result = result.flatMap((p) => subtractGroundPolygon(p, obstacle));
  return result;
};
