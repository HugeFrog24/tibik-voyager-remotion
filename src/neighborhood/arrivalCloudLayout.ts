import { cloudDensityField, SCHOOL_CLOUDS } from "./cloudField.ts";
/** Local wisps for the high crane descent, separate from the 550m sky field.
 * Fixed world registration; they do not follow the camera. */
export const ARRIVAL_CLOUD = {
  base: 60,
  depth: 78,
  period: 300,
  offset: [0.31, 0.57],
  steps: 48,
  extinction: 0.04,
  maxOpacity: 0.16,
  maxDistance: 600,
} as const;
const mod = (n: number) => ((n % 1) + 1) % 1;
/** Trilinear CPU counterpart of the GPU volume sample, used for depth/coverage
 * regressions. Same immutable seeded density field, no render-time RNG. */
/** @internal Test/build inspection API; retained outside the render graph. */
export const arrivalCloudDensity = (p: readonly number[], seconds: number) => {
  const c = ARRIVAL_CLOUD,
    n = SCHOOL_CLOUDS.size,
    h = (p[1] - c.base) / c.depth;
  if (h <= 0 || h >= 1) return 0;
  const uv = [
      mod(p[0] / c.period + c.offset[0] - (seconds * 2.4) / c.period),
      h,
      mod(p[2] / c.period + c.offset[1] - (seconds * 0.6) / c.period),
    ],
    q = uv.map((v) => v * n - 0.5),
    base = q.map(Math.floor),
    a = q.map((v, i) => v - base[i]),
    field = cloudDensityField();
  let density = 0;
  for (let z = 0; z < 2; z++)
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const ix = (((base[0] + x) % n) + n) % n,
          iy = Math.max(0, Math.min(n - 1, base[1] + y)),
          iz = (((base[2] + z) % n) + n) % n;
        density +=
          (field[ix + n * (iy + n * iz)] / 255) *
          (x ? a[0] : 1 - a[0]) *
          (y ? a[1] : 1 - a[1]) *
          (z ? a[2] : 1 - a[2]);
      }
  return density;
};
/** @internal Test/build inspection API; retained outside the render graph. */
export const arrivalCloudOpacity = (
  origin: readonly number[],
  ray: readonly number[],
  distance: number,
  seconds: number,
) => {
  const c = ARRIVAL_CLOUD;
  if (Math.abs(ray[1]) < 1e-6) return 0;
  const hits = [
      (c.base - origin[1]) / ray[1],
      (c.base + c.depth - origin[1]) / ray[1],
    ],
    begin = Math.max(0, Math.min(...hits)),
    end = Math.min(distance, c.maxDistance, Math.max(...hits));
  if (end <= begin) return 0;
  const ds = (end - begin) / c.steps;
  let optical = 0;
  for (let i = 0; i < c.steps; i++) {
    const t = begin + (i + 0.5) * ds;
    optical +=
      arrivalCloudDensity(
        origin.map((v, j) => v + ray[j] * t),
        seconds,
      ) *
      ds *
      c.extinction;
  }
  return c.maxOpacity * (1 - Math.exp(-optical));
};
