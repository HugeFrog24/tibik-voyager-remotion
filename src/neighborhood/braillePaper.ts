import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
/** The emerged portion of the sheet leaves the rear of the platen, then curls away from the typist (+X). */
export const braillePaperPoint = (v: number, z: number) =>
  new Vector3(
    -0.119 - 0.17 * v * v + 0.003 * (z / 0.15) ** 2 * v,
    0.159 + 0.055 * (2 * v - v * v),
    z,
  );
export const braillePaperGeometry = () => {
  const vertices: number[] = [],
    indices: number[] = [],
    rows = 28,
    cols = 8;
  for (let y = 0; y <= rows; y++)
    for (let x = 0; x <= cols; x++)
      vertices.push(
        ...braillePaperPoint(y / rows, -0.15 + (0.3 * x) / cols).toArray(),
      );
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const a = y * (cols + 1) + x,
        b = a + 1,
        c = a + cols + 1,
        d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};
