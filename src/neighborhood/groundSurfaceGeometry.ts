import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  ShapeUtils,
  Vector2,
} from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData.ts";
import type { GroundPoint } from "./sceneTypes.ts";

type Patch = {
  polygon: GroundPoint[];
  color: string;
  pitch: readonly [number, number];
  gap: number;
  stagger?: boolean;
  gridYaw?: number;
  gridOrigin?: readonly [number, number];
  bond?: "herringbone";
};
const cross = (a: GroundPoint, b: GroundPoint, c: GroundPoint) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const groundNoise = (x: number, z: number) => {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const clip = (subject: GroundPoint[], boundary: GroundPoint[]) => {
  let out = subject;
  const orientation =
    cross(boundary[0], boundary[1], boundary[2]) >= 0 ? 1 : -1;
  for (let edge = 0; edge < boundary.length && out.length; edge++) {
    const a = boundary[edge],
      b = boundary[(edge + 1) % boundary.length],
      input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const p = input[i],
        q = input[(i + 1) % input.length],
        dp = orientation * cross(a, b, p),
        dq = orientation * cross(a, b, q);
      if (dp >= -1e-9) out.push(p);
      if (dp >= 0 !== dq >= 0) {
        const t = dp / (dp - dq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
  }
  return out;
};

/** Clip to the actual DGM triangles, so even thin flush paving cannot sink into the source terrain. */
export const groundSurfaceGeometry = (
  data: NeighborhoodData,
  patches: Patch[],
  top: number,
  undulation = 0,
) => {
  const positions: number[] = [],
    colors: number[] = [],
    uvs: number[] = [];
  const cell = data.sizeMeters / data.terrain.divisions,
    origin = -data.sizeMeters / 2;
  const emit = (polygon: GroundPoint[], color: Color) => {
    if (polygon.length < 3) return;
    const x0 = Math.min(...polygon.map((p) => p[0])),
      x1 = Math.max(...polygon.map((p) => p[0]));
    const z0 = Math.min(...polygon.map((p) => p[1])),
      z1 = Math.max(...polygon.map((p) => p[1]));
    for (
      let c = Math.floor((x0 - origin) / cell);
      c <= Math.floor((x1 - origin) / cell);
      c++
    ) {
      for (
        let r = Math.floor((z0 - origin) / cell);
        r <= Math.floor((z1 - origin) / cell);
        r++
      ) {
        const x = origin + c * cell,
          z = origin + r * cell;
        const a: GroundPoint = [x, z],
          b: GroundPoint = [x + cell, z],
          d: GroundPoint = [x, z + cell],
          e: GroundPoint = [x + cell, z + cell];
        for (const triangle of [
          [a, d, b],
          [b, d, e],
        ]) {
          const part = clip(polygon, triangle);
          for (let i = 1; i < part.length - 1; i++) {
            let corners = [part[0], part[i], part[i + 1]];
            const area = cross(
              ...(corners as [GroundPoint, GroundPoint, GroundPoint]),
            );
            if (Math.abs(area) < 1e-10) continue;
            if (area > 0) corners = corners.reverse();
            for (const [px, pz] of corners) {
              const wave =
                undulation *
                (Math.sin(px * 1.7 + pz * 0.42) * 0.55 +
                  Math.sin(pz * 2.1 - px * 0.3) * 0.45);
              positions.push(
                px,
                terrainSurfaceHeight(data, px, pz) +
                  // Above-ground relief may not reveal the source DGM at its
                  // troughs. Preserve intentional below-ground surfaces.
                  (top > 0 && undulation > 0
                    ? Math.max(Math.min(top, 0.001), top + wave)
                    : top + wave),
                pz,
              );
              colors.push(color.r, color.g, color.b);
              uvs.push(px * 6, pz * 6);
            }
          }
        }
      }
    }
  };
  for (const patch of patches) {
    const contour = patch.polygon.map((p) => new Vector2(...p));
    const triangles = ShapeUtils.triangulateShape(contour, [])
      .map((t) => t.map((i) => patch.polygon[i]))
      .filter((t) => Math.abs(cross(t[0], t[1], t[2])) > 1e-8);
    const c = Math.cos(patch.gridYaw ?? 0),
      s = Math.sin(patch.gridYaw ?? 0);
    const [ox, oz] = patch.gridOrigin ?? [0, 0];
    const grid = patch.polygon.map(([x, z]) => [
      (x - ox) * c - (z - oz) * s,
      (x - ox) * s + (z - oz) * c,
    ]);
    const x0 = Math.min(...grid.map((p) => p[0])),
      x1 = Math.max(...grid.map((p) => p[0]));
    const z0 = Math.min(...grid.map((p) => p[1])),
      z1 = Math.max(...grid.map((p) => p[1]));
    const [w, h] = patch.pitch;
    const herringbone = patch.bond === "herringbone",
      stepX = herringbone ? h : w;
    for (
      let row = Math.floor(z0 / h) - (herringbone ? 1 : 0);
      row * h < z1;
      row++
    ) {
      const shift = !herringbone && patch.stagger && row % 2 ? w / 2 : 0;
      for (
        let col = Math.floor((x0 - shift) / stepX) - (herringbone ? 1 : 0);
        col * stepX + shift < x1;
        col++
      ) {
        const phase = (((col + row) % 4) + 4) % 4;
        if (herringbone && phase !== 0 && phase !== 2) continue;
        const tw = herringbone ? (phase === 0 ? 2 * h : h) : w;
        const th = herringbone && phase === 2 ? 2 * h : h;
        const x = col * stepX + (herringbone ? 0 : shift),
          z = row * h,
          g = patch.gap / 2;
        const tile: GroundPoint[] = (
          [
            [x + g, z + g],
            [x + tw - g, z + g],
            [x + tw - g, z + th - g],
            [x + g, z + th - g],
          ] as GroundPoint[]
        ).map(([x, z]) => [x * c + z * s + ox, -x * s + z * c + oz]);
        const color = new Color(patch.color).multiplyScalar(
          patch.gap ? 0.94 + groundNoise(x, z) * 0.12 : 1,
        );
        for (const triangle of triangles) emit(clip(tile, triangle), color);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
};
