import type { MeshPhysicalMaterial } from "three";

/** Straight-through slab approximation: two Fresnel interfaces plus Beer-Lambert
 * absorption. No caustics/multiple internal bounces. Inputs use linear RGB. */
export const glassDirectTransmission = (
  m: MeshPhysicalMaterial,
  cosine = 1,
): [number, number, number] => {
  const c = Math.max(0.001, Math.min(1, Math.abs(cosine)));
  const ior = Math.max(1, m.ior),
    r0 = ((ior - 1) / (ior + 1)) ** 2;
  const reflection = r0 + (1 - r0) * (1 - c) ** 5;
  const internalCosine = Math.sqrt(1 - (1 - c * c) / (ior * ior));
  const distance = m.thickness / internalCosine;
  const channel = (tint: number, attenuation: number) =>
    m.transmission *
    (1 - reflection) ** 2 *
    tint *
    (Number.isFinite(m.attenuationDistance) && m.attenuationDistance > 0
      ? Math.max(0.000001, attenuation) ** (distance / m.attenuationDistance)
      : 1);
  return [
    channel(m.color.r, m.attenuationColor.r),
    channel(m.color.g, m.attenuationColor.g),
    channel(m.color.b, m.attenuationColor.b),
  ];
};
