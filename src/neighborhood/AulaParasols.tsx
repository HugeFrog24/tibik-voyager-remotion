import { useEffect, useMemo } from "react";
import { BufferGeometry, Color, Float32BufferAttribute } from "three";

/** Closed cloth shape and fittings interpreted from the user's July 2022 view. */
export const AulaParasols = ({
  positions,
}: {
  positions: [number, number, number][];
}) => {
  const cloth = useMemo(() => {
    const p: number[] = [],
      colors: number[] = [],
      profile = [
        [0.12, 1.1],
        [0.22, 1.27],
        [0.18, 1.85],
        [0.115, 2.5],
        [0.035, 3.0],
        [0, 3.08],
      ];
    const point = (row: number, col: number) => {
      const a = (col / 20) * Math.PI * 2,
        [r, y] = profile[row];
      return [
        Math.cos(a) * r * (col % 2 ? 0.78 : 1),
        y,
        Math.sin(a) * r * (col % 2 ? 0.78 : 1),
      ];
    };
    for (let row = 0; row < profile.length - 1; row++)
      for (let col = 0; col < 20; col++) {
        const corners = [
          point(row, col),
          point(row, col + 1),
          point(row + 1, col + 1),
          point(row + 1, col),
        ];
        const color = new Color(col % 2 ? "#2454a0" : "#3274c5");
        for (const i of [0, 2, 1, 0, 3, 2]) {
          p.push(...corners[i]);
          colors.push(color.r, color.g, color.b);
        }
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(p, 3));
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => cloth.dispose(), [cloth]);
  return (
    <group name="Four closed blue parasols on the Aula terrace edge">
      {positions.map((position, i) => (
        <group key={i} position={position}>
          <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.09, 0.6]} />
            <meshStandardMaterial color="#777d79" roughness={0.95} />
          </mesh>
          <mesh position={[0, 1.56, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.032, 3.05, 12]} />
            <meshStandardMaterial
              color="#a3adb0"
              metalness={0.55}
              roughness={0.45}
            />
          </mesh>
          <mesh geometry={cloth} castShadow receiveShadow>
            <meshStandardMaterial vertexColors roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.199, 0.015, 5, 20]} />
            <meshStandardMaterial color="#1d4893" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
