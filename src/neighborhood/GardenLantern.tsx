import { GLASS_MATERIAL } from "./glassMaterials";
/** Source-observed mushroom-cap garden lantern, shared by the pavilion gates. */
export const GardenLantern = ({
  position,
}: {
  position: [number, number, number];
}) => (
  <group
    name="Cylindrical glazed garden lantern with shallow conical cap"
    position={position}
  >
    <mesh position={[0, 0.13, 0]} castShadow>
      <cylinderGeometry args={[0.17, 0.23, 0.26, 7]} />
      <meshStandardMaterial color="#bbbcb0" roughness={1} />
    </mesh>
    <mesh position={[0, 1.58, 0]} castShadow>
      <cylinderGeometry args={[0.028, 0.045, 3.16, 12]} />
      <meshStandardMaterial color="#a0aba3" metalness={0.6} roughness={0.48} />
    </mesh>
    <mesh position={[0, 3.28, 0]}>
      <cylinderGeometry args={[0.16, 0.16, 0.29, 24]} />
      <meshPhysicalMaterial {...GLASS_MATERIAL} roughness={0.14} />
    </mesh>
    <mesh position={[0, 3.28, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 0.23, 12]} />
      <meshStandardMaterial color="#e9dfbc" roughness={0.5} />
    </mesh>
    {[0, 1, 2, 3].map((i) => (
      <mesh
        key={i}
        position={[
          Math.cos((i * Math.PI) / 2) * 0.16,
          3.28,
          Math.sin((i * Math.PI) / 2) * 0.16,
        ]}
        castShadow
      >
        <boxGeometry args={[0.014, 0.31, 0.014]} />
        <meshStandardMaterial
          color="#64736a"
          metalness={0.45}
          roughness={0.6}
        />
      </mesh>
    ))}
    <mesh position={[0, 3.49, 0]} castShadow>
      <coneGeometry args={[0.4, 0.15, 32]} />
      <meshStandardMaterial color="#8b9890" metalness={0.55} roughness={0.5} />
    </mesh>
    <mesh position={[0, 3.12, 0]}>
      <cylinderGeometry args={[0.18, 0.18, 0.035, 24]} />
      <meshStandardMaterial color="#77877d" metalness={0.4} roughness={0.6} />
    </mesh>
  </group>
);
