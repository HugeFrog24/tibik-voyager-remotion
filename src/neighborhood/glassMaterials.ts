import { Color, DoubleSide } from "three";

/** Dielectric glass: high transmission with retained Fresnel reflection. */
export const GLASS_MATERIAL = {
  color: "#edf5f4",
  metalness: 0,
  roughness: 0.075,
  transmission: 1,
  opacity: 1,
  transparent: false,
  ior: 1.52,
  thickness: 0.006,
  attenuationColor: "#d8ebe5",
  attenuationDistance: 1.5,
  envMapIntensity: 1,
  side: DoubleSide,
  depthWrite: true,
} as const;
export const VEHICLE_GLASS_MATERIAL = {
  userData: { opticalFamily: "vehicle" },
  ...GLASS_MATERIAL,
  color: "#c0d0d2",
  roughness: 0.045,
  thickness: 0.006,
  attenuationColor: "#829ca2",
  attenuationDistance: 0.025,
};
export const MIRROR_MATERIAL = {
  color: "#edf1f0",
  metalness: 1,
  roughness: 0.045,
  userData: { reflectionSurface: true },
};
/** Old opaque-pane colors become a mild tint, not a dark diffuse paint. */
export const glassTint = (color: string) =>
  new Color(color).lerp(new Color("#f4faf9"), 0.92);
