import { BufferGeometry, Float32BufferAttribute } from "three";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import {
  easternStreetPlan,
  streetWalkOffset,
} from "./zscherbenerEastStreetLayout.ts";

/** Actual DGM clipping, with shallow photo-interpreted sidewalk/kerb ramps. */
export const easternStreetGeometries = (
  data: NeighborhoodData,
  plan = easternStreetPlan(data),
) => {
  const roads = groundSurfaceGeometry(data, plan.roads, 0.002);
  const walks = groundSurfaceGeometry(data, plan.walks, 0);
  const kerbs = groundSurfaceGeometry(
    data,
    plan.kerbs.map((p) => ({
      ...p,
      pitch: [0.95, 0.16] as const,
      gap: 0.004,
    })),
    0,
  );
  for (const geom of [walks, kerbs]) {
    const p = geom.getAttribute("position");
    for (let i = 0; i < p.count; i++)
      p.setY(i, p.getY(i) + streetWalkOffset(p.getX(i)));
    p.needsUpdate = true;
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
  }
  const paint = groundSurfaceGeometry(
    data,
    plan.marks.map((p) => ({
      polygon: p.polygon,
      color: "#d8d5c7",
      pitch: [1000, 1000] as const,
      gap: 0,
    })),
    0.009,
  );
  // Narrow faded repair strips in the southern slabs are plain replacement
  // paving, not an inferred outdoor tactile guidance route.
  const repairs = groundSurfaceGeometry(
    data,
    plan.walks
      .filter((p) => p.id.startsWith("main-walk-1-"))
      .map((p) => ({
        ...p,
        color: "#b7b7ab",
        polygon: p.polygon.map(
          ([x, z], i) =>
            [x, z + (i < p.polygon.length / 2 ? 0.8 : -0.8)] as [
              number,
              number,
            ],
        ),
      })),
    0,
  );
  const r = repairs.getAttribute("position");
  for (let i = 0; i < r.count; i++)
    r.setY(i, r.getY(i) + streetWalkOffset(r.getX(i)) + 0.001);
  repairs.computeVertexNormals();
  repairs.computeBoundingSphere();
  const sidePositions: number[] = [];
  for (const kerb of plan.kerbs) {
    const edge = kerb.polygon.slice(0, kerb.polygon.length / 2);
    for (let j = 1; j < edge.length; j++) {
      const a = edge[j - 1],
        b = edge[j],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4);
      for (let k = 0; k < n; k++) {
        const points = [k / n, (k + 1) / n].map(
          (t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] as const,
        );
        const vertices = points.flatMap(([x, z]) => [
          [x, terrainSurfaceHeight(data, x, z) + 0.002, z],
          [x, terrainSurfaceHeight(data, x, z) + streetWalkOffset(x), z],
        ]);
        for (const i of [0, 2, 1, 1, 2, 3]) sidePositions.push(...vertices[i]);
      }
    }
  }
  const kerbFaces = new BufferGeometry();
  kerbFaces.setAttribute(
    "position",
    new Float32BufferAttribute(sidePositions, 3),
  );
  kerbFaces.computeVertexNormals();
  kerbFaces.computeBoundingSphere();
  return { roads, walks, kerbs, paint, repairs, kerbFaces };
};
