import {
  mergeVertices,
  mergeGeometries,
} from "three/addons/utils/BufferGeometryUtils.js";
import { Color } from "three";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { sandReliefHeight, type SandPatch } from "./schoolSandLayout.ts";

/** Actual clipped geometry and normals (also visible to shadows/reflections),
 * not a screen-space bump illusion. Original DGM and borders are retained. */
export const schoolSandGeometry = (
  data: NeighborhoodData,
  patches: SandPatch[],
) => {
  const parts = patches.map((p) => {
    const g = groundSurfaceGeometry(
      data,
      [{ polygon: p.polygon, color: p.color, pitch: [0.1, 0.1], gap: 0 }],
      p.top,
    );
    const positions = g.getAttribute("position"),
      colors = g.getAttribute("color"),
      base = new Color(p.color);
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        z = positions.getZ(i),
        h = sandReliefHeight(p, x, z);
      positions.setY(i, terrainSurfaceHeight(data, x, z) + p.top + h);
      const c = base.clone().multiplyScalar(0.98 + h * 0.35);
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    g.deleteAttribute("normal");
    const smooth = mergeVertices(g, 1e-5);
    g.dispose();
    return smooth;
  });
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  merged.computeBoundingSphere();
  return merged;
};
