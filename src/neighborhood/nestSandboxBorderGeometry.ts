import { BufferGeometry, Float32BufferAttribute } from "three";
import { NEST_SANDBOXES } from "./nestSwingLayout.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
/** Buried retaining timber under the existing round logs. The logs interpolate
 * corner heights while the surveyed terrain dips by up to 12 cm midway; this
 * solid skirt closes that space without flattening the terrain or loose sand. */
export const nestSandboxBorderGeometry = (data: NeighborhoodData) => {
  const vertices: number[] = [],
    indices: number[] = [];
  for (const polygon of NEST_SANDBOXES)
    for (let edge = 0; edge < polygon.length; edge++) {
      const a = polygon[edge],
        b = polygon[(edge + 1) % polygon.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz),
        nx = (-dz / length) * 0.048,
        nz = (dx / length) * 0.048,
        ha = terrainSurfaceHeight(data, ...a) + 0.08,
        hb = terrainSurfaceHeight(data, ...b) + 0.08,
        n = Math.ceil(length / 0.1);
      for (let i = 0; i < n; i++) {
        const base = vertices.length / 3;
        for (const u of [i / n, (i + 1) / n]) {
          const x = a[0] + dx * u,
            z = a[1] + dz * u,
            top = ha + (hb - ha) * u,
            bottom =
              Math.min(
                terrainSurfaceHeight(data, x + nx, z + nz),
                terrainSurfaceHeight(data, x - nx, z - nz),
              ) - 0.04;
          vertices.push(
            x + nx,
            bottom,
            z + nz,
            x - nx,
            bottom,
            z - nz,
            x - nx,
            top,
            z - nz,
            x + nx,
            top,
            z + nz,
          );
        }
        for (const face of [
          [0, 3, 2, 1],
          [4, 5, 6, 7],
          [0, 1, 5, 4],
          [1, 2, 6, 5],
          [2, 3, 7, 6],
          [3, 0, 4, 7],
        ])
          indices.push(
            ...[face[0], face[1], face[2], face[0], face[2], face[3]].map(
              (j) => base + j,
            ),
          );
      }
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};
