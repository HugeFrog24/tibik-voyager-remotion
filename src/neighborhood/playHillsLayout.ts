import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import { groundNoise } from "./groundSurfaceGeometry.ts";

/** Aerial footprint; elevations and tunnel dimensions are interpreted from the user sketch. */
export const PLAY_HILLS = {
  center: [46, 32] as const,
  size: [16, 6.6] as const,
  // Trim only the western apron; keep crest and tunnel world anchors.
  boundsX: [39.2, 55.2] as const,
  peaks: [-5.7, 0, 5.7] as const,
  tunnelRadius: 0.55,
  tunnelInnerRadius: 0.5,
  tunnelLength: 7.1,
};
/** @internal Test/build inspection API; retained outside the render graph. */
export const playHillRise = (x: number, z: number) => {
  const c = PLAY_HILLS,
    edge = Math.max(0, Math.min(1,
      (c.center[0] + x - c.boundsX[0]) / 1.0,
      (c.boundsX[1] - c.center[0] - x) / 1.8));
  const along =
    0.38 +
    c.peaks.reduce<number>(
      (sum, p, i) =>
        sum + [1.25, 1.05, 1.1][i] * Math.exp(-(((x - p) / 2.1) ** 2)),
      0,
    );
  return (
    along *
    edge *
    edge *
    (3 - 2 * edge) *
    Math.max(0, 0.5 + 0.5 * Math.cos((Math.PI * z) / (c.size[1] / 2)))
  );
};
export const playTunnelPlacement = (data: NeighborhoodData) => {
  const c = PLAY_HILLS,
    [cx, cz] = c.center;
  // Use the two mouths' ground, not the pre-existing DGM bump under the hill.
  const pipeBase =
    Math.max(
      ...[-1, 1].map((s) =>
        terrainSurfaceHeight(data, cx, cz + (s * c.size[1]) / 2),
      ),
    ) + 0.012;
  return { pipeBase, pipeY: pipeBase + c.tunnelRadius };
};
export const playHillsGeometry = (data: NeighborhoodData) => {
  const c = PLAY_HILLS,
    [cx, cz] = c.center;
  const { pipeBase, pipeY } = playTunnelPlacement(data);
  const g = new BufferGeometry(),
    positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const nx = 104,
    nz = 60;
  for (let ix = 0; ix <= nx; ix++)
    for (let iz = 0; iz <= nz; iz++) {
      const x = c.boundsX[0] - cx + (ix / nx) * (c.boundsX[1] - c.boundsX[0]),
        z = -c.size[1] / 2 + (iz / nz) * c.size[1];
      const y =
        terrainSurfaceHeight(data, cx + x, cz + z) + 0.004 + playHillRise(x, z);
      positions.push(cx + x, y, cz + z);
      uv.push(x * 2, z * 2);
      const color = new Color("#73804f").multiplyScalar(
        0.88 + groundNoise(ix * 0.7, iz * 0.8) * 0.21,
      );
      colors.push(color.r, color.g, color.b);
    }
  // Remove any surface triangle whose XY projection touches the pipe aperture.
  // This leaves an actual through opening instead of drawing a red disk on soil.
  const crossesPipe = (ids: number[]) => {
    const pts = ids.map((id) => [
      positions[id * 3] - cx,
      positions[id * 3 + 1] - pipeY,
    ]);
    const r = c.tunnelRadius + 0.025;
    if (pts.some(([x, y]) => x * x + y * y < r * r)) return true;
    for (let i = 0; i < 3; i++) {
      const a = pts[i],
        b = pts[(i + 1) % 3],
        dx = b[0] - a[0],
        dy = b[1] - a[1];
      const t = Math.max(
        0,
        Math.min(1, -(a[0] * dx + a[1] * dy) / (dx * dx + dy * dy || 1)),
      );
      if ((a[0] + t * dx) ** 2 + (a[1] + t * dy) ** 2 < r * r) return true;
    }
    return false;
  };
  for (let ix = 0; ix < nx; ix++)
    for (let iz = 0; iz < nz; iz++) {
      const a = ix * (nz + 1) + iz,
        b = a + nz + 1;
      for (const tri of [
        [a, a + 1, b + 1],
        [a, b + 1, b],
      ])
        if (!crossesPipe(tri)) indices.push(...tri);
    }
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const outer: number[] = [],
    inner: number[] = [],
    lips: number[] = [],
    segments = 96;
  const mouth = (angle: number, side: number, radius: number) => {
    const x = Math.sin(angle) * radius,
      y = pipeY + Math.cos(angle) * radius;
    // Intersect each edge point with the actual hill slope, making angled mouths.
    let low = 0,
      high = c.size[1] / 2;
    for (let i = 0; i < 24; i++) {
      const z = (low + high) / 2,
        surface =
          terrainSurfaceHeight(data, cx + x, cz + side * z) +
          0.004 +
          playHillRise(x, side * z);
      if (surface > y) low = z;
      else high = z;
    }
    return [cx + x, y, cz + side * (high + 0.012)] as [number, number, number];
  };
  const edge = (angle: number, side: number) => {
    const o = mouth(angle, side, c.tunnelRadius),
      i: [number, number, number] = [
        cx + Math.sin(angle) * c.tunnelInnerRadius,
        pipeY + Math.cos(angle) * c.tunnelInnerRadius,
        o[2],
      ];
    return { o, i };
  };
  for (let n = 0; n < segments; n++) {
    const a = (n / segments) * Math.PI * 2,
      b = ((n + 1) / segments) * Math.PI * 2;
    const na = edge(a, -1),
      nb = edge(b, -1),
      sa = edge(a, 1),
      sb = edge(b, 1);
    outer.push(...na.o, ...sa.o, ...sb.o, ...na.o, ...sb.o, ...nb.o);
    inner.push(...na.i, ...sb.i, ...sa.i, ...na.i, ...nb.i, ...sb.i);
    for (const [p, q] of [
      [na, nb],
      [sb, sa],
    ])
      lips.push(...p.o, ...q.o, ...q.i, ...p.o, ...q.i, ...p.i);
  }
  const make = (p: number[]) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(p, 3));
    geometry.computeVertexNormals();
    return geometry;
  };
  return {
    geometry: g,
    pipeY,
    pipeBase,
    pipeOuter: make(outer),
    pipeInner: make(inner),
    pipeMouths: make(lips),
  };
};
