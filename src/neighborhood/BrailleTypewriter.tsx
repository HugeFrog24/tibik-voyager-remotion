import { boxAdder } from "./boxLayout";
import { useEffect, useMemo } from "react";
import { DoubleSide, ExtrudeGeometry, Shape } from "three";
import { braillePaperGeometry, braillePaperPoint } from "./braillePaper";
import { CLASSROOM, CLASSROOM_BRAILLER as B } from "./classroomLayout";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import type { FacadeBox } from "./sceneTypes.ts";

/** Appearance reference: classic mechanical Perkins-style brailler. No branding
 * or assertion of the exact photographed model. Keys face the seated user (+X). */
export const BrailleTypewriter = () => {
  const paper = useMemo(() => braillePaperGeometry(), []);
  useEffect(() => () => paper.dispose(), [paper]);
  const housing = useMemo(() => {
    const s = new Shape();
    s.moveTo(-0.15, 0);
    s.lineTo(0.15, 0);
    s.lineTo(0.15, 0.035);
    s.quadraticCurveTo(0.145, 0.065, 0.1, 0.068);
    s.lineTo(0.025, 0.068);
    s.lineTo(-0.025, 0.115);
    s.quadraticCurveTo(-0.09, 0.16, -0.145, 0.12);
    s.lineTo(-0.15, 0);
    s.closePath();
    return new ExtrudeGeometry(s, {
      depth: 0.37,
      bevelEnabled: true,
      bevelSize: 0.007,
      bevelThickness: 0.007,
      bevelSegments: 3,
      steps: 1,
    });
  }, []);
  useEffect(() => () => housing.dispose(), [housing]);
  const boxes: FacadeBox[] = [];
  const add = boxAdder(boxes);
  add(0, 0.013, 0, 0.31, 0.016, 0.395, "#294a5c");
  for (const x of [-0.11, 0.11])
    for (const z of [-0.15, 0.15])
      add(x, 0.005, z, 0.035, 0.01, 0.04, "#242d31");
  // Six chord keys, central space bar, outer line-feed and backspace controls.
  for (const z of B.keyPositions)
    add(0.128, 0.1, z, 0.073, 0.014, 0.028, "#d8d9cc");
  add(0.14, 0.1, 0, 0.082, 0.014, 0.049, "#e0e1d3");
  for (const z of [-0.174, 0.174])
    add(0.12, 0.1, z, 0.07, 0.014, 0.026, "#424c50");
  add(-0.085, 0.145, 0, 0.016, 0.018, 0.37, "#b9c3c4");
  add(-0.047, 0.17, 0.025, 0.052, 0.025, 0.028, "#798c94");
  // Unlabelled paper with small raised-dot samples rather than lesson text.
  for (let cell = 0; cell < 8; cell++)
    for (const dot of [0, 1, 3]) {
      const col = dot % 2,
        row = Math.floor(dot / 2);
      const v = (0.235 + row * 0.007 - 0.159) / 0.19,
        z = -0.105 + cell * 0.028 + col * 0.007;
      const point = braillePaperPoint(v, z);
      add(
        point.x + 0.001,
        point.y + 0.0005,
        point.z,
        0.002,
        0.003,
        0.003,
        "#c9cebf",
      );
    }
  return (
    <group
      name="Blue mechanical braille typewriter"
      position={[B.x, CLASSROOM.desktopTop + 0.002, B.z]}
    >
      <mesh
        geometry={housing}
        position={[0, 0.022, -0.185]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={B.bodyBlue}
          roughness={0.5}
          metalness={0.22}
        />
      </mesh>
      <FacadeBatch boxes={boxes} />
      <mesh
        name="Thin backward-curled braille sheet"
        geometry={paper}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#eeeedd"
          roughness={0.95}
          side={DoubleSide}
        />
      </mesh>
      {/* Platen and paper-feed knobs run across the keyboard width. */}
      <mesh
        position={[-0.095, 0.157, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.023, 0.023, 0.36, 20]} />
        <meshStandardMaterial color="#303a3d" roughness={0.8} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            position={[-0.095, 0.157, side * 0.217]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.034, 0.034, 0.035, 16]} />
            <meshStandardMaterial
              color="#bec9c9"
              roughness={0.43}
              metalness={0.3}
            />
          </mesh>
          <FacadeRail
            a={[-0.05, 0.19, side * 0.15]}
            b={[-0.015, 0.255, side * 0.15]}
            radius={0.006}
            color="#bac8ca"
          />
        </group>
      ))}
      <FacadeRail
        a={[-0.015, 0.255, -0.15]}
        b={[-0.015, 0.255, 0.15]}
        radius={0.007}
        color="#b9c6c8"
      />
      <FacadeRail
        a={[-0.04, 0.17, -0.16]}
        b={[0.035, 0.13, -0.16]}
        radius={0.008}
        color="#bac4c6"
      />
    </group>
  );
};
