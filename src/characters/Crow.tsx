import { useEffect, useLayoutEffect, useMemo } from "react";
import { DoubleSide } from "three";
import { createCrowWing, poseCrowWing } from "./crowWingGeometry";

/** Shared original flying crow. Bent vertices also feed real normals, depth
 * and shadows; no rigid-wing trick or render-history animation. */
export const Crow = ({
  seconds,
  phase = 0,
  wingbeat = 3.1,
  scale = 1,
}: {
  seconds: number;
  phase?: number;
  wingbeat?: number;
  scale?: number;
}) => {
  const wings = useMemo(() => [-1, 1].map(createCrowWing), []);
  useLayoutEffect(() => {
    wings.forEach((wing) => poseCrowWing(wing, seconds, phase, wingbeat));
  }, [wings, seconds, phase, wingbeat]);
  useEffect(() => () => wings.forEach((w) => w.geometry.dispose()), [wings]);
  return (
    <group name="Crow — flexing elbow and feather-tip wings" scale={scale}>
      <mesh scale={[0.105, 0.105, 0.25]} castShadow>
        <sphereGeometry args={[1, 20, 12]} />
        <meshStandardMaterial color="#090b10" roughness={0.73} />
      </mesh>
      <mesh position={[0, 0.065, 0.22]} scale={[0.079, 0.077, 0.09]} castShadow>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#080a0d" roughness={0.67} />
      </mesh>
      <mesh
        position={[0, 0.055, 0.34]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <coneGeometry args={[0.037, 0.18, 4]} />
        <meshStandardMaterial color="#15161a" roughness={0.62} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.068, 0.087, 0.252]}>
          <sphereGeometry args={[0.009, 8, 6]} />
          <meshStandardMaterial color="#030303" roughness={0.15} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh
          key={`shoulder${s}`}
          position={[s * 0.1, 0.035, 0.02]}
          scale={[0.055, 0.04, 0.1]}
          castShadow
        >
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#090b10" roughness={0.73} />
        </mesh>
      ))}
      {wings.map(({ geometry, side }) => (
        <mesh key={side} geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial
            color="#090b10"
            roughness={0.7}
            metalness={0.08}
            side={DoubleSide}
          />
        </mesh>
      ))}
      {[-1, 0, 1].map((s) => (
        <mesh
          key={s}
          position={[s * 0.035, -0.005, -0.32]}
          rotation={[0, s * 0.14, 0]}
          scale={[0.045, 0.012, 0.16]}
          castShadow
        >
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#080a0e" roughness={0.82} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group
          key={s}
          position={[s * 0.045, -0.09, -0.1]}
          rotation={[0.8, 0, 0]}
        >
          <mesh position={[0, -0.025, 0]} castShadow>
            <cylinderGeometry args={[0.008, 0.009, 0.065, 6]} />
            <meshStandardMaterial color="#17181a" />
          </mesh>
          <mesh position={[0, -0.055, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.006, 0.007, 0.06, 6]} />
            <meshStandardMaterial color="#17181a" />
          </mesh>
        </group>
      ))}
    </group>
  );
};
