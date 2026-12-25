import { useEffect, useMemo } from "react";
import { ExtrudeGeometry, Shape } from "three";
import { FacadeRail } from "./FacadeRail";

const rounded = (w: number, h: number, r: number) => {
  const s = new Shape(),
    x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  s.closePath();
  return new ExtrudeGeometry(s, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.004,
    bevelSegments: 3,
    curveSegments: 12,
  });
};
/** Fixed pose of a freely swivelling five-caster office chair; no arms/pedal. */
export const ClassroomOfficeChair = () => {
  const shapes = useMemo(
    () => [rounded(0.46, 0.44, 0.045), rounded(0.45, 0.48, 0.035)],
    [],
  );
  useEffect(() => () => shapes.forEach((g) => g.dispose()), [shapes]);
  return (
    <group name="Teacher black swivel office chair" rotation={[0, -0.1, 0]}>
      <mesh
        geometry={shapes[0]}
        position={[0, 0.42, 0]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#303538" roughness={0.95} />
      </mesh>
      <mesh
        geometry={shapes[1]}
        position={[0.19, 0.74, 0]}
        rotation={[0, Math.PI / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#292e32" roughness={0.95} />
      </mesh>
      <mesh position={[0.15, 0.52, 0]}>
        <boxGeometry args={[0.048, 0.23, 0.09]} />
        <meshStandardMaterial color="#242b2e" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.402, 0]}>
        <boxGeometry args={[0.32, 0.035, 0.32]} />
        <meshStandardMaterial color="#252c30" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.26, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.27, 20]} />
        <meshStandardMaterial color="#252d31" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.019, 0.019, 0.095, 20]} />
        <meshStandardMaterial color="#9ca6a8" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.055, 0.075, 0.05, 20]} />
        <meshStandardMaterial color="#242b30" roughness={0.6} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i * Math.PI * 2) / 5,
          x = Math.cos(a) * 0.28,
          z = Math.sin(a) * 0.28;
        return (
          <group key={i}>
            <FacadeRail
              a={[0, 0.13, 0]}
              b={[x, 0.075, z]}
              color="#272f33"
              radius={0.018}
            />
            <group position={[x, 0.035, z]} rotation={[0, -a, 0]}>
              <mesh position={[0, 0.025, 0]}>
                <boxGeometry args={[0.035, 0.035, 0.025]} />
                <meshStandardMaterial color="#20272b" />
              </mesh>
              {[-1, 1].map((side) => (
                <mesh
                  key={side}
                  position={[0, 0, side * 0.018]}
                  rotation={[Math.PI / 2, 0, 0]}
                  castShadow
                >
                  <cylinderGeometry args={[0.032, 0.032, 0.014, 20]} />
                  <meshStandardMaterial color="#1c2326" roughness={0.85} />
                </mesh>
              ))}
            </group>
          </group>
        );
      })}
    </group>
  );
};
