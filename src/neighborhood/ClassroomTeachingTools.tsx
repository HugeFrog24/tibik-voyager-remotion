import { useEffect, useMemo } from "react";
import {
  CanvasTexture,
  ExtrudeGeometry,
  Path,
  Shape,
  SRGBColorSpace,
} from "three";
import { CLASSROOM_TOOL_BOARD as B } from "./classroomLayout";

const ink = "#3b4036",
  tool = "#e4be61";
const Box = ({
  at,
  size,
  color = tool,
  angle = 0,
}: {
  at: [number, number, number];
  size: [number, number, number];
  color?: string;
  angle?: number;
}) => (
  <mesh position={at} rotation={[0, 0, angle]} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.65} />
  </mesh>
);

/** Wall-hung classroom demonstration instruments, approximately 5–7× desk scale. */
export const ClassroomTeachingTools = () => {
  const resources = useMemo(() => {
    const triangle = new Shape();
    triangle.moveTo(-0.3, 0);
    triangle.lineTo(0.3, 0);
    triangle.lineTo(0, 0.3);
    triangle.closePath();
    const hole = new Path();
    hole.moveTo(-0.16, 0.055);
    hole.lineTo(0, 0.215);
    hole.lineTo(0.16, 0.055);
    hole.closePath();
    triangle.holes.push(hole);
    const parabola = new Shape();
    parabola.moveTo(-0.29, 0.15);
    parabola.quadraticCurveTo(0, -0.37, 0.29, 0.15);
    parabola.lineTo(0.29, 0.09);
    parabola.quadraticCurveTo(0, -0.43, -0.29, 0.09);
    parabola.closePath();
    const geometries = [triangle, parabola].map(
      (s) =>
        new ExtrudeGeometry(s, {
          depth: 0.014,
          bevelEnabled: true,
          bevelSize: 0.002,
          bevelThickness: 0.002,
          bevelSegments: 1,
          curveSegments: 40,
        }),
    );
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 1536;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#c2a277";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = "#4e4b38";
    c.textAlign = "center";
    c.font = "bold 34px sans-serif";
    c.fillText("TAFELZEICHENGERÄTE", 384, 67);
    c.font = "24px sans-serif";
    c.fillText("GEODREIECK", 443, 590);
    c.fillText("PARABEL", 443, 886);
    c.fillText("ZIRKEL", 330, 1472);
    c.fillText("ZOLLSTOCK", 620, 1472);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return { geometries, map };
  }, []);
  useEffect(
    () => () => {
      resources.geometries.forEach((g) => g.dispose());
      resources.map.dispose();
    },
    [resources],
  );
  return (
    <group
      name="Oversized chalkboard teaching-instrument board"
      position={[B.x, B.centerY, B.z]}
      rotation={[0, Math.PI / 2, 0]}
    >
      <Box at={[0, 0, 0]} size={[B.width, B.height, 0.035]} color="#8d7453" />
      <mesh position={[0, 0, 0.019]}>
        <planeGeometry args={[B.width - 0.035, B.height - 0.035]} />
        <meshStandardMaterial map={resources.map} roughness={0.85} />
      </mesh>
      {/* A metre ruler, with 100 centimetre divisions, hung vertically. */}
      <group name="Metre classroom ruler" position={[-0.345, 0.12, 0.05]}>
        <Box at={[0, 0, 0]} size={[0.095, 1.0, 0.018]} />
        {Array.from({ length: 101 }, (_, i) => (
          <Box
            key={i}
            at={[
              0.047 - (i % 10 === 0 ? 0.035 : i % 5 === 0 ? 0.025 : 0.014) / 2,
              0.5 - i / 100,
              0.011,
            ]}
            size={[
              i % 10 === 0 ? 0.035 : i % 5 === 0 ? 0.025 : 0.014,
              0.0015,
              0.002,
            ]}
            color={ink}
          />
        ))}
      </group>
      <group
        name="60 cm demonstration Geodreieck"
        position={[0.06, 0.37, 0.052]}
      >
        <mesh geometry={resources.geometries[0]} castShadow>
          <meshStandardMaterial color={tool} roughness={0.48} />
        </mesh>
        {Array.from({ length: 61 }, (_, i) => (
          <Box
            key={i}
            at={[-0.3 + i / 100, i % 10 === 0 ? 0.018 : 0.009, 0.018]}
            size={[0.0015, i % 10 === 0 ? 0.036 : 0.018, 0.002]}
            color={ink}
          />
        ))}
        <mesh position={[0, 0, 0.02]}>
          <ringGeometry args={[0.041, 0.044, 64, 1, 0, Math.PI]} />
          <meshStandardMaterial color={ink} />
        </mesh>
        {Array.from({ length: 19 }, (_, i) => (
          <Box
            key={i}
            at={[
              0.06 * Math.cos((i * Math.PI) / 18),
              0.06 * Math.sin((i * Math.PI) / 18),
              0.02,
            ]}
            size={[0.0015, 0.012, 0.002]}
            color={ink}
            angle={(i * Math.PI) / 18 - Math.PI / 2}
          />
        ))}
      </group>
      <group
        name="Large chalkboard parabola template"
        position={[0.07, 0.08, 0.053]}
      >
        <mesh geometry={resources.geometries[1]} castShadow>
          <meshStandardMaterial color="#d6bb73" roughness={0.5} />
        </mesh>
        {[-1, 1].map((side) => (
          <Box
            key={side}
            at={[side * 0.275, 0.09, 0.01]}
            size={[0.04, 0.12, 0.024]}
          />
        ))}
      </group>
      <group
        name="Large chalk-holding compass Zirkel"
        position={[-0.045, -0.2, 0.065]}
      >
        {[-1, 1].map((side) => (
          <group key={side} rotation={[0, 0, side * 0.22]}>
            <Box
              at={[0, -0.27, 0]}
              size={[0.032, 0.54, 0.025]}
              color="#aeb5ab"
            />
            <Box
              at={[0, -0.55, 0]}
              size={[0.04, 0.08, 0.034]}
              color={side === 1 ? "#f3efe0" : "#424a44"}
            />
            <mesh position={[0, -0.605, 0]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.014, 0.04, 12]} />
              <meshStandardMaterial
                color={side === 1 ? "#f4f0e2" : "#7d898a"}
                metalness={0.5}
                roughness={0.4}
              />
            </mesh>
          </group>
        ))}
        <Box at={[0, 0.04, 0]} size={[0.06, 0.12, 0.035]} color="#486a7c" />
        <mesh position={[0, 0, 0.028]}>
          <circleGeometry args={[0.035, 24]} />
          <meshStandardMaterial
            color="#d5d9ce"
            metalness={0.6}
            roughness={0.3}
          />
        </mesh>
      </group>
      <group
        name="Oversized folding rule Zollstock"
        position={[0.29, -0.46, 0.06]}
      >
        {Array.from({ length: 10 }, (_, i) => (
          <group
            key={i}
            position={[(i % 2) * 0.025, -i * 0.028, i * 0.0015]}
            rotation={[0, 0, i % 2 ? 0.23 : -0.23]}
          >
            <Box at={[0, 0, 0]} size={[0.035, 0.24, 0.008]} color="#e7d398" />
            {Array.from({ length: 13 }, (_, j) => (
              <Box
                key={j}
                at={[0.008, -0.11 + j * 0.018, 0.005]}
                size={[0.012, 0.0014, 0.001]}
                color={ink}
              />
            ))}
            <mesh position={[0, 0.104, 0.007]}>
              <circleGeometry args={[0.01, 12]} />
              <meshStandardMaterial
                color="#aa8c3d"
                metalness={0.6}
                roughness={0.4}
              />
            </mesh>
          </group>
        ))}
      </group>
      {[
        [-0.345, 0.66],
        [0.06, 0.7],
        [-0.045, -0.18],
        [0.29, -0.3],
      ].map(([x, y], i) => (
        <Box
          key={i}
          at={[x, y, 0.04]}
          size={[0.02, 0.04, 0.045]}
          color="#738077"
        />
      ))}
    </group>
  );
};
