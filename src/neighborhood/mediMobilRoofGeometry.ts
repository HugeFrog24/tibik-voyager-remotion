import { BufferGeometry, Float32BufferAttribute } from "three";
import type { mediMobilRegistration } from "./mediMobilLayout.ts";
/** Corrugated annular shell. DOM1 supports the outward rise; the folds and
 * edge thickness are interpretations of the live ground views, not LoD2 data. */
export const mediMobilRoofGeometry = (
  r: ReturnType<typeof mediMobilRegistration>,
) => {
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = [],
    n = r.ribs * 8,
    rings = 16;
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i <= n; i++) {
      const t = j / rings,
        a = (i / n) * Math.PI * 2,
        radius = r.domeRadius + (r.roofRadius - r.domeRadius) * t;
      positions.push(
        r.center[0] + radius * Math.cos(a),
        r.innerRoofY +
          t * (r.outerRoofY - r.innerRoofY) +
          0.16 * t * Math.cos(r.ribs * a),
        r.center[1] + radius * Math.sin(a),
      );
      uv.push(i / n, j / rings);
      if (j < rings && i < n) {
        const k = j * (n + 1) + i;
        indices.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
};
