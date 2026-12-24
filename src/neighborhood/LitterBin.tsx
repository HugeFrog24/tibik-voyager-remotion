import { DoubleSide } from "three";
import { LITTER_BIN_DIMENSIONS } from "./litterBinLayout";

/** Shared original sports bin: open body, recessed bottom, rolled rim and post. */
export const LitterBin = ({
  position,
  rotationY = 0,
  name = "Open school litter bin",
}: {
  position: [number, number, number];
  rotationY?: number;
  name?: string;
}) => {
  const { radius } = LITTER_BIN_DIMENSIONS;
  return (
    <group name={name} position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 0.88, 0.58, 32, 1, true]} />
        <meshStandardMaterial
          color="#59665c"
          roughness={0.85}
          metalness={0.35}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.275, 0]} receiveShadow>
        <cylinderGeometry args={[radius * 0.88, radius * 0.88, 0.018, 32]} />
        <meshStandardMaterial color="#252d28" roughness={1} />
      </mesh>
      <mesh position={[0, 0.845, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius, 0.014, 6, 40]} />
        <meshStandardMaterial
          color="#747c70"
          roughness={0.72}
          metalness={0.4}
        />
      </mesh>
      <mesh position={[0, 0.425, -0.15]} castShadow>
        <boxGeometry args={[0.055, 0.85, 0.055]} />
        <meshStandardMaterial color="#454e48" roughness={0.8} metalness={0.3} />
      </mesh>
    </group>
  );
};
