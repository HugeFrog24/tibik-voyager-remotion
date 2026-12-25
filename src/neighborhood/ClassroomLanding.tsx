import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  SRGBColorSpace,
} from "three";
import { CLASSROOM } from "./classroomLayout";
import {
  CLASSROOM_PLATE as P,
  classroomLandingLayout,
} from "./classroomLandingLayout";
import type { NeighborhoodData } from "./neighborhoodData";
import { horizontalBasisRotation } from "./sceneGeometry";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { FacadeRail } from "./FacadeRail";
import type { FacadeBox } from "./sceneTypes";

/** A threshold-connected landing in the existing east stair bay, not an offset room map. */
export const ClassroomLanding = ({
  data,
  cutaway = false,
}: {
  data: NeighborhoodData;
  cutaway?: boolean;
}) => {
  const l = useMemo(() => classroomLandingLayout(data), [data]),
    r = l.room;
  const resources = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 744;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#f1f0eb";
    c.fillRect(0, 0, 768, 744);
    c.textAlign = "center";
    const line = (text: string, y: number, color: string, size: number) => {
      c.fillStyle = color;
      c.font = `bold ${size}px Arial, sans-serif`;
      c.fillText(text, 384, y, 675);
    };
    line(P.room, 195, "#4e82ac", 116);
    line(P.lines[0], 399, "#26282b", 111);
    line(P.lines[1], 561, "#26282b", 106);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const vertices = [l.floor.left, l.floor.right].flatMap((x) =>
      [l.floor.north, l.floor.south].flatMap((z) => [
        x,
        r.lowCeiling.c + r.lowCeiling.a * x + r.lowCeiling.b * z,
        z,
      ]),
    );
    const ceiling = new BufferGeometry();
    ceiling.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    ceiling.setIndex([0, 2, 3, 0, 3, 1]);
    ceiling.computeVertexNormals();
    return { map, ceiling };
  }, [l, r]);
  useEffect(
    () => () => {
      resources.map.dispose();
      resources.ceiling.dispose();
    },
    [resources],
  );
  const boxes: FacadeBox[] = [];
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) => boxes.push({ position: [x, y, z], scale: [w, h, d], color });
  const midX = (l.floor.left + l.floor.right) / 2,
    depth = l.floor.south;
  // The floor starts at the classroom floor edge, bridging the wall thickness through its real doorway.
  box(midX, -0.04, depth / 2, 1.7, 0.08, depth, "#b7bcb7");
  for (let x = l.floor.left; x < l.floor.right; x += 0.3)
    box(x, 0.0008, depth / 2, 0.003, 0.001, depth, "#969e99");
  for (let z = 0; z < depth; z += 0.3)
    box(midX, 0.0008, z, 1.7, 0.001, 0.003, "#969e99");
  box(midX, 1.28, -0.07, 1.7, 2.56, 0.14, CLASSROOM.colors.wall);
  // Extend the existing inner blue jamb up to the stair-side plaster face.
  for (const s of [-1, 1])
    box(
      r.width + 0.0705,
      l.door.height / 2,
      l.door.center + s * (l.door.width / 2 + 0.028),
      0.119,
      l.door.height + 0.075,
      0.055,
      CLASSROOM.colors.blue,
    );
  box(
    r.width + 0.0705,
    l.door.height + 0.026,
    l.door.center,
    0.119,
    0.055,
    l.door.width + 0.11,
    CLASSROOM.colors.blue,
  );
  // Blue returns cover the plaster depth between the recessed leaf and outer jamb.
  for (const side of [-1, 1])
    box(
      r.width + 0.07,
      l.door.height / 2,
      l.door.center + side * (l.door.width / 2 - 0.002),
      0.14,
      l.door.height,
      0.006,
      CLASSROOM.colors.blue,
    );
  const [px, py, pz] = l.plateCenter;
  box(px - 0.012, py, pz, 0.012, P.height, P.width, "#c9ccc5");
  for (const side of [-1, 1])
    box(
      px + 0.003,
      py,
      pz + side * (P.width / 2 + P.frame / 2),
      0.016,
      P.height + P.frame,
      P.frame,
      "#6e7875",
    );
  box(
    px + 0.003,
    py - P.height / 2 - P.frame / 2,
    pz,
    0.016,
    P.frame,
    l.holderWidth,
    "#6e7875",
  );
  // A short descending flight remains open at the adjoining corridor end.
  for (let i = 0; i < 6; i++)
    box(
      r.width + 0.91,
      -0.09 - i * 0.18,
      depth + 0.13 + i * 0.26,
      1.1,
      0.18,
      0.26,
      "#afb5b0",
    );
  return (
    <group
      name="Classroom east stair landing and room 306 plate"
      position={r.origin}
      quaternion={horizontalBasisRotation(r.east, r.south)}
    >
      <FacadeBatch boxes={boxes} />
      <mesh position={[px + 0.0005, py, pz]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[P.width, P.height]} />
        <meshStandardMaterial map={resources.map} roughness={0.75} />
      </mesh>
      {!cutaway ? (
        <mesh geometry={resources.ceiling}>
          <meshStandardMaterial color="#dedecf" side={2} />
        </mesh>
      ) : null}
      <mesh position={[r.width + 0.85, 2.43, 0.73]}>
        <boxGeometry args={[0.8, 0.035, 0.15]} />
        <meshStandardMaterial
          color="#ededdf"
          emissive="#f5f3d9"
          emissiveIntensity={0.5}
        />
      </mesh>
      <FacadeRail
        a={[r.width + 1.54, 0.9, depth]}
        b={[r.width + 1.54, -0.18, depth + 1.56]}
        color="#8d9896"
        radius={0.023}
      />
      {[0, 1.56].map((z, i) => (
        <FacadeRail
          key={z}
          a={[r.width + 1.54, -i * 1.08, depth + z]}
          b={[r.width + 1.54, 0.9 - i * 1.08, depth + z]}
          color="#8d9896"
          radius={0.02}
        />
      ))}
      {[1.04, 0.89].map((y) => (
        <mesh
          key={y}
          position={[r.width + 0.022, y, l.door.center - 0.34]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <circleGeometry args={[0.026, 32]} />
          <meshStandardMaterial color="#dedbc5" roughness={0.55} />
        </mesh>
      ))}
      <FacadeRail
        a={[r.width + 0.025, 1.04, l.door.center - 0.34]}
        b={[r.width + 0.084, 1.04, l.door.center - 0.34]}
        color="#dedbc5"
        radius={0.012}
      />
      <FacadeRail
        a={[r.width + 0.084, 1.04, l.door.center - 0.34]}
        b={[r.width + 0.084, 1.04, l.door.center - 0.24]}
        color="#dedbc5"
        radius={0.012}
      />
      <mesh
        position={[r.width + 0.023, 0.89, l.door.center - 0.34]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <circleGeometry args={[0.006, 16]} />
        <meshStandardMaterial color="#404849" />
      </mesh>
    </group>
  );
};
