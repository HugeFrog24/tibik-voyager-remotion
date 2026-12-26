/** Interpreted fair-weather cumulus; scene metres, not reconstructed weather. */
export const SCHOOL_CLOUDS = {
  seed: 24671,
  size: 128,
  period: 3600,
  base: 550,
  depth: 400,
  wind: [2.4, 0.6] as const,
  extinction: 0.004,
  maxOpacity: 0.65,
  maxDistance: 24000,
  steps: 64,
} as const;
const mod = (x: number, n: number) => ((x % n) + n) % n;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, y: number, z: number, seed: number) => {
  let h =
    (Math.imul(x, 73856093) ^
      Math.imul(y, 19349663) ^
      Math.imul(z, 83492791) ^
      seed) >>>
    0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (
  x: number,
  y: number,
  z: number,
  period: number,
  seed: number,
) => {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    iz = Math.floor(z);
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const u = fade(x - ix),
    v = fade(y - iy),
    w = fade(z - iz);
  let n = 0;
  for (let dz = 0; dz < 2; dz++)
    for (let dy = 0; dy < 2; dy++)
      for (let dx = 0; dx < 2; dx++)
        n +=
          hash(mod(ix + dx, period), iy + dy, mod(iz + dz, period), seed) *
          (dx ? u : 1 - u) *
          (dy ? v : 1 - v) *
          (dz ? w : 1 - w);
  return n;
};
const billow = (
  x: number,
  y: number,
  z: number,
  period: number,
  seed: number,
) => {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    iz = Math.floor(z);
  let nearest = Infinity;
  for (let dz = -1; dz <= 1; dz++)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const a = ix + dx,
          b = iy + dy,
          c = iz + dz,
          px = mod(a, period),
          pz = mod(c, period);
        const fx = a + 0.15 + 0.7 * hash(px, b, pz, seed);
        const fy = b + 0.15 + 0.7 * hash(px, b, pz, seed + 1);
        const fz = c + 0.15 + 0.7 * hash(px, b, pz, seed + 2);
        nearest = Math.min(
          nearest,
          (x - fx) ** 2 + (y - fy) ** 2 + (z - fz) ** 2,
        );
      }
  return 1 - smooth(0.2, 0.95, Math.sqrt(nearest));
};
/** Fixed integer hash, periodic X/Z lattice and a zero-density top/bottom.
 * One immutable CPU field is shared by independent GPU textures/captures. */
let field: Uint8Array | undefined;
export const cloudDensityField = () => {
  if (field) return field;
  const c = SCHOOL_CLOUDS,
    n = c.size,
    data = new Uint8Array(n * n * n);
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x + 0.5) / n,
          h = (y + 0.5) / n,
          v = (z + 0.5) / n;
        const sample = (f: number, s: number) =>
          noise(u * f, (h * f * c.depth) / c.period, v * f, f, s);
        const shape =
          0.6 * sample(6, c.seed) +
          0.25 * sample(12, c.seed + 9) +
          0.15 * sample(24, c.seed + 19);
        const puff = billow(
          u * 24,
          (h * 24 * c.depth) / c.period,
          v * 24,
          24,
          c.seed + 31,
        );
        const body = smooth(0.48, 0.62, shape * 0.73 + puff * 0.27);
        const eroded = Math.max(
          0,
          body - (1 - body) * sample(48, c.seed + 67) * 0.2,
        );
        const weather = smooth(
          0.43,
          0.66,
          noise(u * 4, 0.41, v * 4, 4, c.seed + 101),
        );
        const profile = smooth(0, 0.12, h) * (1 - smooth(0.48, 0.99, h));
        data[x + n * (y + n * z)] = Math.round(
          255 * eroded * profile * weather,
        );
      }
  field = data;
  return data;
};

/** Reduce in JS double precision before upload; avoids multi-million-second
 * float time losing subframe motion. The wrapped field has no seam in X/Z. */
export const cloudDrift = (seconds: number): readonly [number, number] => [
  mod((seconds * SCHOOL_CLOUDS.wind[0]) / SCHOOL_CLOUDS.period, 1),
  mod((seconds * SCHOOL_CLOUDS.wind[1]) / SCHOOL_CLOUDS.period, 1),
];
