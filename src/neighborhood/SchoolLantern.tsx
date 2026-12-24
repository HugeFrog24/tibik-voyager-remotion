/** Shared blue cone used on the north entrance poles and the west-yard pole. */
export const SchoolLanternHead = () => <mesh castShadow>
  <coneGeometry args={[0.29, 0.30, 12]} />
  <meshStandardMaterial color="#6e91ad" roughness={0.65} metalness={0.12} />
</mesh>;

export const BlueSchoolLantern = ({ position }: { position: [number, number, number] }) =>
  <group position={position} name="Blue school lantern, hood projecting north">
    <mesh position={[0, 2.175, 0]} castShadow>
      <cylinderGeometry args={[.045, .045, 4.35, 12]} />
      <meshStandardMaterial color="#6e91ad" roughness={.7} metalness={.15} />
    </mesh>
    <mesh position={[0, 4.25, -.09]} castShadow>
      <boxGeometry args={[.06, .06, .24]} />
      <meshStandardMaterial color="#6e91ad" roughness={.7} metalness={.15} />
    </mesh>
    <group position={[0, 4.35, -.18]}><SchoolLanternHead /></group>
  </group>;
