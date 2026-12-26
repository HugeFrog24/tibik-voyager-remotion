import {
  SCHOOL_CLOUDS,
  cloudDrift,
  cloudDensityField,
} from "../../src/neighborhood/cloudField.ts";
const mod = (x: number, n: number) => ((x % n) + n) % n;
/** CPU equivalent of trilinear texture sampling, for optical/coverage audits. */
export const sampleCloudDensity = (
  x: number,
  y: number,
  z: number,
  seconds: number,
) => {
  const c = SCHOOL_CLOUDS,
    n = c.size,
    h = (y - c.base) / c.depth;
  if (h <= 0 || h >= 1) return 0;
  const drift = cloudDrift(seconds),
    data = cloudDensityField();
  const q = [
    mod(x / c.period - drift[0], 1) * n - 0.5,
    h * n - 0.5,
    mod(z / c.period - drift[1], 1) * n - 0.5,
  ];
  const a = q.map(Math.floor),
    f = q.map((v, i) => v - a[i]);
  let value = 0;
  for (let dz = 0; dz < 2; dz++)
    for (let dy = 0; dy < 2; dy++)
      for (let dx = 0; dx < 2; dx++) {
        const ix = mod(a[0] + dx, n),
          iy = Math.max(0, Math.min(n - 1, a[1] + dy)),
          iz = mod(a[2] + dz, n);
        value +=
          (data[ix + n * (iy + n * iz)] / 255) *
          (dx ? f[0] : 1 - f[0]) *
          (dy ? f[1] : 1 - f[1]) *
          (dz ? f[2] : 1 - f[2]);
      }
  return value;
};

/** Independently integrates optical depth in the same world layer. LOD0 CPU
 * reference; native shader diagnostics cover the GPU mip filtering path. */
export const cloudOpacity = (
  origin: readonly number[],
  ray: readonly number[],
  seconds: number,
  steps = 128,
) => {
  const c = SCHOOL_CLOUDS;
  if (Math.abs(ray[1]) < 0.001) return 0;
  const a = (c.base - origin[1]) / ray[1],
    b = (c.base + c.depth - origin[1]) / ray[1];
  const start = Math.max(0, Math.min(a, b)),
    end = Math.min(c.maxDistance, Math.max(a, b));
  if (end <= start) return 0;
  const ds = (end - start) / steps;
  let tau = 0;
  for (let i = 0; i < steps; i++) {
    const t = start + (i + 0.5) * ds;
    tau +=
      sampleCloudDensity(
        origin[0] + ray[0] * t,
        origin[1] + ray[1] * t,
        origin[2] + ray[2] * t,
        seconds,
      ) *
      ds *
      c.extinction;
  }
  return c.maxOpacity * (1 - Math.exp(-tau));
};
