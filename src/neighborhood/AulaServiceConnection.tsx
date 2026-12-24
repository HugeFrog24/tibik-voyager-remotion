import { appendBox } from "./boxLayout";
import { useMemo } from "react";

import { FacadeBatch } from "./SchoolCourtyardFacades";
import type { FacadeBox } from "./sceneTypes.ts";
import { AULA_SERVICE, type AulaRegistration } from "./aulaLayout";
import {
  SERVICE_CONNECTION,
  serviceConnectionLayout,
  backstageShell,
  serviceDoorPose,
} from "./aulaConnectionLayout";

/** One physical leaf with handles on both sides, shared by every inspection. */
export const AulaServiceConnection = ({
  room: r,
  doorOpen,
  cutaway,
  lightsOn,
}: {
  room: AulaRegistration;
  doorOpen: number;
  cutaway: boolean;
  lightsOn: boolean;
}) => {
  const c = useMemo(() => serviceConnectionLayout(r), [r]),
    door = AULA_SERVICE.corridorDoor,
    pose = serviceDoorPose(r, doorOpen);
  const model = useMemo(() => {
    const walls: FacadeBox[] = [...c.walls, ...backstageShell(cutaway)],
      storage: FacadeBox[] = [];
    const add = appendBox;
    if (!cutaway && c.east > c.west) {
      add(
        walls,
        (c.west + c.east) / 2,
        c.ceiling + 0.04,
        (c.north + c.south) / 2,
        c.east - c.west,
        0.08,
        c.south - c.north,
        "#e9e9df",
      );
    }
    // Staff backroom shelving with folded neutral stock, kept away from the door.
    for (const x of [7.28, 10.05]) {
      for (const z of [-6.6, -5.1])
        add(storage, x, 0.95, z, 0.045, 1.9, 0.045, "#829393");
      for (const y of [0.2, 0.66, 1.12, 1.6])
        add(storage, x, y, -5.85, 0.54, 0.035, 1.65, "#aebbbb");
      for (const [y, z] of [
        [0.38, -6.3],
        [0.84, -5.35],
        [1.3, -6.2],
      ])
        add(storage, x, y, z, 0.4, 0.29, 0.48, "#c8d0c8");
    }
    return { walls, storage };
  }, [c, cutaway]);
  return (
    <group name="Connected service passage and enclosed staff/backstage room">
      <FacadeBatch boxes={model.walls} />
      <FacadeBatch boxes={model.storage} />

      <group
        name="One shared red east-wall service door"
        position={pose.hinge}
        rotation={[0, pose.angle, 0]}
      >
        <mesh
          position={[0, door.height / 2, (door.width - 0.05) / 2]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.055, door.height - 0.015, door.width - 0.05]} />
          <meshStandardMaterial
            color={SERVICE_CONNECTION.doorColor}
            roughness={0.56}
          />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.038, 0.22, (door.width - 0.05) / 2]}>
              <boxGeometry args={[0.018, 0.3, door.width - 0.13]} />
              <meshStandardMaterial
                color="#bec5c0"
                metalness={0.75}
                roughness={0.35}
              />
            </mesh>
            <mesh position={[s * 0.045, 1.01, door.width - 0.18]}>
              <boxGeometry args={[0.022, 0.19, 0.05]} />
              <meshStandardMaterial
                color="#c0c6be"
                metalness={0.75}
                roughness={0.28}
              />
            </mesh>
            <mesh position={[s * 0.078, 1.035, door.width - 0.23]}>
              <boxGeometry args={[0.08, 0.028, 0.17]} />
              <meshStandardMaterial
                color="#d2d7cf"
                metalness={0.8}
                roughness={0.28}
              />
            </mesh>
          </group>
        ))}
      </group>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[
            c.east + 0.008,
            door.height / 2,
            door.z + (s * door.width) / 2,
          ]}
        >
          <boxGeometry args={[0.15, door.height + 0.07, 0.065]} />
          <meshStandardMaterial
            color={SERVICE_CONNECTION.frameColor}
            roughness={0.65}
          />
        </mesh>
      ))}
      <mesh position={[c.east + 0.008, door.height + 0.018, door.z]}>
        <boxGeometry args={[0.15, 0.065, door.width + 0.075]} />
        <meshStandardMaterial
          color={SERVICE_CONNECTION.frameColor}
          roughness={0.65}
        />
      </mesh>
      {!cutaway
        ? [
            { x: 10.6, y: 2.1, z: -1.7 },
            { x: 8.6, y: 2.1, z: -5.6 },
          ].map((p, i) => (
            <group key={i}>
              <mesh position={[p.x, p.y, p.z]}>
                <boxGeometry args={[1.0, 0.035, 0.16]} />
                <meshStandardMaterial
                  color="#edf3ef"
                  emissive="#eff8f2"
                  emissiveIntensity={lightsOn ? 0.7 : 0}
                />
              </mesh>
              {lightsOn ? (
                <pointLight
                  position={[p.x, p.y - 0.15, p.z]}
                  intensity={6}
                  distance={5}
                  decay={2}
                  color="#f0f7ef"
                />
              ) : null}
            </group>
          ))
        : null}
    </group>
  );
};
