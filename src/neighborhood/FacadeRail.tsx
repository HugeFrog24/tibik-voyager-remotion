import { Quaternion, Vector3 } from "three";

export type FacadeRailSegment = { a: [number, number, number]; b: [number, number, number] };

export const FacadeRail = ({ a, b, color = "#9aaca9", radius=.026 }: FacadeRailSegment & { color?: string; radius?:number }) => {
  const start = new Vector3(...a), end = new Vector3(...b), direction = end.clone().sub(start);
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize());
  return <mesh position={start.add(end).multiplyScalar(0.5)} quaternion={rotation} castShadow>
    <cylinderGeometry args={[radius, radius, direction.length(), 8]} />
    <meshStandardMaterial color={color} metalness={0.45} roughness={0.48} />
  </mesh>;
};
