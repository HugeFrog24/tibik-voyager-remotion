import { DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import { VEHICLE_GLASS_MATERIAL, MIRROR_MATERIAL } from "./glassMaterials.ts";

// Thin cut-out body panels must occlude sunlight from either side. Three's
// default inverted shadow side can otherwise skip the solid opposite wall.
export const VEHICLE_PANEL_SHADOW_SIDE = DoubleSide;
export const parkingVehiclePaint = (color: string) =>
  new MeshPhysicalMaterial({
    color,
    roughness: 0.27,
    metalness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
    side: DoubleSide,
    shadowSide: VEHICLE_PANEL_SHADOW_SIDE,
  });

export const parkingVehicleMaterials = () => ({
  rubber: new MeshStandardMaterial({
    color: "#15191a",
    roughness: 0.92,
    side: DoubleSide,
  }),
  trim: new MeshStandardMaterial({
    color: "#20292b",
    roughness: 0.58,
    side: DoubleSide,
  }),
  chrome: new MeshStandardMaterial({
    color: "#bac1c2",
    metalness: 0.85,
    roughness: 0.24,
    side: DoubleSide,
  }),
  glass: new MeshPhysicalMaterial(VEHICLE_GLASS_MATERIAL),
  lens: new MeshPhysicalMaterial({
    ...VEHICLE_GLASS_MATERIAL,
    color: "#edf1ee",
    attenuationDistance: 1,
    roughness: 0.12,
    thickness: 0.003,
  }),
  mirror: new MeshPhysicalMaterial({ ...MIRROR_MATERIAL, side: DoubleSide }),
  red: new MeshPhysicalMaterial({
    color: "#8e1019",
    roughness: 0.22,
    clearcoat: 1,
    metalness: 0.18,
    side: DoubleSide,
  }),
  amber: new MeshPhysicalMaterial({
    color: "#c96313",
    roughness: 0.24,
    clearcoat: 1,
    side: DoubleSide,
  }),
  white: new MeshPhysicalMaterial({
    color: "#d6e0d9",
    roughness: 0.12,
    metalness: 0.18,
    clearcoat: 1,
    side: DoubleSide,
  }),
  lamp: new MeshStandardMaterial({
    color: "#2e3739",
    roughness: 0.35,
    metalness: 0.25,
    side: DoubleSide,
  }),
  seat: new MeshStandardMaterial({
    color: "#41484a",
    roughness: 0.94,
    side: DoubleSide,
  }),
  dash: new MeshStandardMaterial({
    color: "#2a3031",
    roughness: 0.86,
    side: DoubleSide,
  }),
  brake: new MeshStandardMaterial({
    color: "#737a79",
    metalness: 0.75,
    roughness: 0.45,
    side: DoubleSide,
  }),
});
