import { horizontalBasisRotation } from "./sceneGeometry";
import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
} from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { SchoolChairs } from "./SchoolChairs";
import { FacadeRail } from "./FacadeRail";
import {
  westGroundHallLayout,
  WEST_GROUND_HALL as G,
} from "./westGroundHallLayout";

export const SchoolWestGroundHallway = ({
  data,
  cutaway = false,
  lightsOn = false,
}: {
  data: NeighborhoodData;
  cutaway?: boolean;
  lightsOn?: boolean;
}) => {
  const m = useMemo(() => westGroundHallLayout(data, cutaway), [data, cutaway]),
    r = m.r;
  const q = useMemo(() => horizontalBasisRotation(r.east, r.south), [r]);
  const surfaces = useMemo(() => {
    const positions: number[] = [],
      colors: number[] = [],
      ceiling: number[] = [];
    const quad = (
      out: number[],
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      offset: number,
      color?: Color,
    ) => {
      for (const [x, z] of [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z0],
        [x1, z1],
        [x0, z1],
      ]) {
        out.push(x, r.floorAt(x, z) + offset, z);
        if (color) colors.push(color.r, color.g, color.b);
      }
    };
    for (const [areaIndex, a] of r.surfaces.entries()) {
      quad(positions, a.x0, a.x1, a.z0, a.z1, -0.002, new Color("#77857b"));
      let n = 0;
      for (let x = a.x0; x < a.x1; x += G.tile)
        for (let z = a.z0; z < a.z1; z += G.tile) {
          const c = new Color(a.color).multiplyScalar(
            1 + (((n++ * 7 + areaIndex * 3) % 5) - 2) * 0.012,
          );
          quad(
            positions,
            x + 0.003,
            Math.min(x + G.tile, a.x1) - 0.003,
            z + 0.003,
            Math.min(z + G.tile, a.z1) - 0.003,
            G.finish,
            c,
          );
        }
      if (!cutaway && areaIndex !== 1)
        quad(ceiling, a.x0, a.x1, a.z0, a.z1, G.height);
    }
    const floor = new BufferGeometry();
    floor.setAttribute("position", new Float32BufferAttribute(positions, 3));
    floor.setAttribute("color", new Float32BufferAttribute(colors, 3));
    floor.computeVertexNormals();
    const top = new BufferGeometry();
    top.setAttribute("position", new Float32BufferAttribute(ceiling, 3));
    top.computeVertexNormals();
    return { floor, top };
  }, [r, cutaway]);
  useEffect(
    () => () => {
      surfaces.floor.dispose();
      surfaces.top.dispose();
    },
    [surfaces],
  );
  const doorHeight = cutaway ? 1.32 : G.doorHeight;
  return (
    <group
      name="Connected Erdgeschoss west corridor — van/courtyard/south exits"
      position={r.origin}
      quaternion={q}
    >
      <mesh geometry={surfaces.floor} receiveShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.95} />
      </mesh>
      {!cutaway ? (
        <mesh geometry={surfaces.top}>
          <meshStandardMaterial
            color="#e5e6db"
            side={DoubleSide}
            roughness={0.95}
          />
        </mesh>
      ) : null}
      <FacadeBatch boxes={m.boxes} />
      <FacadeBatch boxes={m.furniture} />
      <group name="Erdgeschoss central ribbed Leitstreifen — corridor floor only">
        <FacadeBatch boxes={m.guidance} roughness={0.85} />
      </group>
      <group name="Red single-leaf doors to the two Hort rooms">
        <FacadeBatch boxes={m.hortDoors} roughness={0.55} />
        <FacadeBatch
          boxes={m.hortDoorHardware}
          metalness={0.75}
          roughness={0.3}
        />
      </group>
      <group name="B1 and B2 black steel bench legs and stretchers">
        <FacadeBatch boxes={m.benchMetal} metalness={0.72} roughness={0.38} />
      </group>
      <group name="Wall-mounted guestbook desk without floor legs">
        <FacadeBatch boxes={m.guestbookDesk} roughness={0.62} />
        <FacadeBatch
          boxes={m.guestbookHardware}
          metalness={0.65}
          roughness={0.4}
        />
        {m.guestbookBraces.map((brace, i) => (
          <FacadeRail key={i} {...brace} radius={0.012} color="#252b2c" />
        ))}
      </group>
      <group
        name="Guestbook chair facing north toward the walkthrough camera"
        position={[
          G.guestbookStation.chairX,
          r.floorAt(G.guestbookStation.chairX, G.guestbookStation.chairZ) +
            G.finish -
            0.006,
          G.guestbookStation.chairZ,
        ]}
      >
        <SchoolChairs
          placements={[
            {
              id: "west-ground-guestbook",
              x: 0,
              z: 0,
              yaw: G.guestbookStation.chairYaw,
            },
          ]}
        />
      </group>
      <group
        name="Lehrerzimmer door"
        position={[0, r.floorAt(0, r.teacherZ), r.teacherZ]}
      >
        <mesh position={[0.003, doorHeight / 2, 0]} castShadow>
          <boxGeometry
            args={[0.045, doorHeight - 0.025, G.teacherDoorWidth - 0.055]}
          />
          <meshStandardMaterial color="#842d37" roughness={0.55} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.045, 0.99, 0.31]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.018, 0.018, 0.09, 10]} />
              <meshStandardMaterial
                color="#b9c9c4"
                metalness={0.75}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[s * 0.04, 0, -0.045]}>
              <boxGeometry args={[0.018, 0.022, 0.12]} />
              <meshStandardMaterial
                color="#bbc9c6"
                metalness={0.7}
                roughness={0.3}
              />
            </mesh>
          </group>
        ))}
      </group>
      {!cutaway
        ? [0, r.width].flatMap((side) =>
            Array.from({ length: 7 }, (_, i) => (
              <mesh
                key={`${side}-${i}`}
                name="Coat hook over wardrobe bench"
                position={[
                  side === 0 ? 0.1 : r.width - 0.1,
                  r.floorAt(side, r.length - 1.45) + 1.55,
                  r.length - 2.16 + i * 0.235,
                ]}
                rotation={[0, Math.PI / 2, 0]}
              >
                <torusGeometry args={[0.043, 0.009, 7, 12, Math.PI * 1.5]} />
                <meshStandardMaterial
                  color="#6e7c79"
                  metalness={0.65}
                  roughness={0.35}
                />
              </mesh>
            )),
          )
        : null}
      {!cutaway
        ? [1, 6, 11, 16, 21, r.length - 1].map((z, i) => (
            <group
              key={i}
              position={[
                r.width / 2,
                r.floorAt(r.width / 2, z) + G.height - 0.14,
                z,
              ]}
            >
              <mesh>
                <boxGeometry args={[r.width * 0.62, 0.07, 0.15]} />
                <meshStandardMaterial color="#c6d0c8" roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.044, 0]}>
                <boxGeometry args={[r.width * 0.59, 0.015, 0.11]} />
                <meshStandardMaterial
                  color="#fffdec"
                  emissive="#fff5da"
                  emissiveIntensity={lightsOn ? 1.5 : 0}
                />
              </mesh>
              {lightsOn ? (
                <pointLight
                  position={[0, -0.08, 0]}
                  intensity={8}
                  distance={7}
                  color="#fff4da"
                  decay={2}
                />
              ) : null}
            </group>
          ))
        : null}
    </group>
  );
};
