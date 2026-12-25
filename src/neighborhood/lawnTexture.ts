import {
  DataTexture,
  LinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from "three";
import { groundNoise } from "./groundSurfaceGeometry.ts";

/** Shared original west-lawn turf; deterministic and generated entirely offline. */
export const createLawnTexture = () => {
  const pixels = new Uint8Array(256 * 256 * 4);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const n = groundNoise(x, y),
        low = groundNoise(Math.floor(x / 24), Math.floor(y / 24));
      const value = 150 + n * 55 + low * 35;
      pixels.set([value, value, value * 0.95, 255], (y * 256 + x) * 4);
    }
  const t = new DataTexture(pixels, 256, 256, RGBAFormat);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(0.035, 0.035);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
};
