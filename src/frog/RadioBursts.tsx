import { useEffect, useMemo } from "react";
import { AdditiveBlending, DataTexture, DoubleSide, RGBAFormat, UnsignedByteType } from "three";
import type { Point3 } from "./rigMath";
import { FLIGHT_DURATION } from "./flightPath";

const BURST_START = 1.4;
const BURST_PERIOD = 4.8;
const PULSE_GAP = 0.25;
const PULSE_LIFETIME = 3.0;
const PULSES_PER_BURST = 3;
const BURST_COUNT = Math.ceil((FLIGHT_DURATION - BURST_START) / BURST_PERIOD) + 1;

const makeSoftRingTexture = () => {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size * 2 - 1;
      const v = (y + 0.5) / size * 2 - 1;
      const radius = Math.hypot(u, v);
      const core = Math.exp(-0.5 * ((radius - 0.72) / 0.044) ** 2);
      const halo = Math.exp(-0.5 * ((radius - 0.72) / 0.125) ** 2);
      const alpha = Math.min(1, core * 0.80 + halo * 0.35);
      const index = (y * size + x) * 4;
      pixels[index] = 255;
      pixels[index + 1] = 255;
      pixels[index + 2] = 255;
      pixels[index + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new DataTexture(pixels, size, size, RGBAFormat, UnsignedByteType);
  texture.needsUpdate = true;
  return texture;
};

export const RadioBursts = ({ position, dishScale, seconds }: {
  position: Point3;
  dishScale: number;
  seconds: number;
}) => {
  const texture = useMemo(makeSoftRingTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);

  const active = [];
  for (let burst = 0; burst < BURST_COUNT; burst++) {
    for (let pulse = 0; pulse < PULSES_PER_BURST; pulse++) {
      const age = seconds - (BURST_START + burst * BURST_PERIOD + pulse * PULSE_GAP);
      if (age < 0 || age > PULSE_LIFETIME) continue;
      const progress = age / PULSE_LIFETIME;
      const radius = dishScale * 0.20 + 4.2 * age;
      const planeScale = radius / 0.72;
      const fadeIn = Math.min(1, progress / 0.13);
      const fadeOut = (1 - progress) ** 0.9;
      active.push({ key: `${burst}-${pulse}`, planeScale, travel: dishScale * 0.55 + 4.0 * age, opacity: 0.72 * fadeIn * fadeOut });
    }
  }

  return (
    <group position={position}>
      {active.map(({ key, planeScale, travel, opacity }) => (
        <mesh key={key} position={[0, 0, travel]} scale={[planeScale, planeScale, 1]}>
          <planeGeometry args={[2, 2]} />
          <meshBasicMaterial
            color="#80cbff"
            map={texture}
            transparent
            opacity={opacity}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
};
