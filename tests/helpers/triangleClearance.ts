import { Box3, Vector3 } from "three";

export type Face = { points: Vector3[]; box: Box3; name: string };
export const face = (points: Vector3[], name: string): Face => ({
  points,
  box: new Box3().setFromPoints(points),
  name,
});
const size = 0.025;
export const cells = (box: Box3) => {
  const keys: string[] = [];
  for (
    let x = Math.floor(box.min.x / size);
    x <= Math.floor(box.max.x / size);
    x++
  )
    for (
      let y = Math.floor(box.min.y / size);
      y <= Math.floor(box.max.y / size);
      y++
    )
      for (
        let z = Math.floor(box.min.z / size);
        z <= Math.floor(box.max.z / size);
        z++
      )
        keys.push(`${x}/${y}/${z}`);
  return keys;
};
// SAT: face normals, all edge cross products, plus in-plane axes for coplanar
// faces. Projecting on normalized axes also permits a conservative 1mm reserve.
export const separated = (a: Face, b: Face, margin: number) => {
  const edges = (p: Vector3[]) => [
    p[1].clone().sub(p[0]),
    p[2].clone().sub(p[1]),
    p[0].clone().sub(p[2]),
  ];
  const ae = edges(a.points),
    be = edges(b.points),
    an = new Vector3().crossVectors(ae[0], ae[1]),
    bn = new Vector3().crossVectors(be[0], be[1]);
  const axes = [
    an,
    bn,
    ...ae.flatMap((e) => be.map((f) => new Vector3().crossVectors(e, f))),
    ...ae.map((e) => new Vector3().crossVectors(an, e)),
    ...be.map((e) => new Vector3().crossVectors(bn, e)),
  ];
  for (const axis of axes) {
    if (axis.lengthSq() < 1e-18) continue;
    axis.normalize();
    const ap = a.points.map((p) => p.dot(axis)),
      bp = b.points.map((p) => p.dot(axis));
    if (
      Math.max(...ap) + margin < Math.min(...bp) ||
      Math.max(...bp) + margin < Math.min(...ap)
    )
      return true;
  }
  return false;
};
