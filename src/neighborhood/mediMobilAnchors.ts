import type { GroundPoint } from "./sceneTypes.ts";
/** Image picks are independent of the LoD2 footprint. DOP20 pixels, north up.
 * Roof edge picks carry about 2px uncertainty; vehicle identities are interpreted. */
export const MEDI_MOBIL_IMAGE = {
  roofEdges: [
    [668, 1216],
    [859, 1216],
    [763, 1121],
    [763, 1312],
  ],
  dome: [761.5, 1214.5],
  vehicles: [
    [773, 1102, "caddy", "#e4e6df", 0.12],
    [787, 1111, "caddy", "#d8ded8", 0.12],
    [864, 1097, "transit", "#f0f0e7", -1.5],
    [890, 1110, "caddy", "#f2f0e4", -0.75],
    [899, 1302, "up", "#d8d044", -1.5],
    [899, 1315, "caddy", "#e7e9e1", -1.5],
  ] as const,
};
/** @internal Image-audit coordinate conversion; not a runtime model API. */
export const mediPixel = ([x, z]: readonly number[]): GroundPoint => [
  (x + 250) * 5,
  (z + 250) * 5,
];
