import { useEffect, useMemo } from "react";
import {
  CatmullRomCurve3,
  MeshPhysicalMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { AULA, type AulaRegistration } from "./aulaLayout";
import { RackServingTrays, TrolleyCrockery } from "./AulaCartLoad";

type HandleProfile = readonly [number, number, number][];
const RACK_HANDLE: HandleProfile = [
  [-0.29, 0.17, 0],
  [-0.29, 1.55, 0],
  [-0.275, 1.66, 0],
  [-0.2, 1.71, 0],
  [0.2, 1.71, 0],
  [0.275, 1.66, 0],
  [0.29, 1.55, 0],
  [0.29, 0.17, 0],
];
const TROLLEY_HANDLE: HandleProfile = [
  [-0.24, 0.18, 0],
  [-0.24, 0.87, 0],
  [-0.225, 0.98, 0],
  [-0.15, 1.035, 0],
  [0.15, 1.035, 0],
  [0.225, 0.98, 0],
  [0.24, 0.87, 0],
  [0.24, 0.18, 0],
];
const useCartHardware = (
  color: string,
  profile: HandleProfile,
  segments: number,
) => {
  const steel = useMemo(() => {
    const material = new MeshPhysicalMaterial({
      color,
      metalness: 0.9,
      roughness: 0.27,
    });
    material.userData.reflectionSurface = true;
    return material;
  }, [color]);
  const handle = useMemo(
    () =>
      new TubeGeometry(
        new CatmullRomCurve3(profile.map((p) => new Vector3(...p))),
        segments,
        0.014,
        8,
        false,
      ),
    [profile, segments],
  );
  useEffect(
    () => () => {
      steel.dispose();
      handle.dispose();
    },
    [steel, handle],
  );
  return { steel, handle };
};

/** Multi-level tray rack, parked beside the staff door on the closed wall. */
export const ServiceTrayRack = () => {
  const c = AULA.trayRack;
  const { steel, handle } = useCartHardware("#c7ced0", RACK_HANDLE, 40);
  return (
    <group
      name="Twenty-level stainless tray rack beside staff door"
      position={[c.x, 0, c.z]}
      rotation={[0, c.yaw, 0]}
    >
      <RackServingTrays steel={steel} />
      {[-0.24, 0.24].map((z) => (
        <mesh
          key={z}
          geometry={handle}
          material={steel}
          position={[0, 0, z]}
          castShadow
          receiveShadow
        />
      ))}
      {Array.from({ length: c.levels }, (_, i) => (
        <group key={i} name={`Tray runners ${i + 1}`}>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh
                position={[s * 0.262, 0.29 + i * 0.064, 0]}
                material={steel}
                receiveShadow
                castShadow
              >
                <boxGeometry args={[0.044, 0.013, 0.48]} />
              </mesh>
              <mesh
                position={[s * 0.282, 0.303 + i * 0.064, 0]}
                material={steel}
              >
                <boxGeometry args={[0.011, 0.032, 0.48]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-0.24, 0.24].map((z) => (
        <mesh key={z} position={[0, 0.22, z]} material={steel}>
          <boxGeometry args={[0.58, 0.025, 0.025]} />
        </mesh>
      ))}
      <mesh position={[0, 1.58, -0.24]} material={steel}>
        <boxGeometry args={[0.58, 0.025, 0.025]} />
      </mesh>
      {[-0.29, 0.29].flatMap((x) =>
        [-0.24, 0.24].map((z) => (
          <group key={`${x}-${z}`}>
            <mesh position={[x, 0.17, z]}>
              <cylinderGeometry args={[0.041, 0.041, 0.018, 14]} />
              <meshStandardMaterial color="#465052" roughness={0.75} />
            </mesh>
            <mesh position={[x, 0.137, z]} material={steel}>
              <cylinderGeometry args={[0.018, 0.018, 0.042, 12]} />
            </mesh>
            <mesh position={[x, 0.11, z + 0.015]} material={steel}>
              <boxGeometry args={[0.06, 0.026, 0.065]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh
                key={s}
                position={[x + s * 0.021, 0.078, z + 0.02]}
                material={steel}
              >
                <boxGeometry args={[0.008, 0.065, 0.037]} />
              </mesh>
            ))}
            <mesh
              position={[x, 0.06, z + 0.02]}
              rotation={[0, Math.PI / 2, 0]}
              castShadow
              receiveShadow
            >
              <torusGeometry args={[0.045, 0.015, 8, 18]} />
              <meshStandardMaterial color="#4c5355" roughness={0.8} />
            </mesh>
            <mesh
              position={[x, 0.06, z + 0.02]}
              rotation={[0, 0, Math.PI / 2]}
              material={steel}
            >
              <cylinderGeometry args={[0.032, 0.032, 0.035, 14]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
};

/** Loaded three-tier catering trolley from the user's supplied photograph, without branding. */
export const ServiceTrolley = ({ room: r }: { room: AulaRegistration }) => {
  const c = AULA.trolley;
  const { steel, handle } = useCartHardware("#bec8ca", TROLLEY_HANDLE, 36);
  return (
    <group
      name="Three-shelf stainless service trolley, south of north east entrance"
      position={[r.width - c.wallInset, 0, c.z]}
    >
      <TrolleyCrockery steel={steel} />
      {[-0.44, 0.44].map((z) => (
        <mesh
          key={z}
          geometry={handle}
          material={steel}
          position={[0, 0, z]}
          castShadow
          receiveShadow
        />
      ))}
      {[0.245, 0.54, 0.835].map((y) => (
        <group key={y} name="Shallow stainless tray">
          <mesh position={[0, y, 0]} material={steel} castShadow receiveShadow>
            <boxGeometry args={[c.width, 0.009, c.length]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh
                position={[s * (c.width / 2 - 0.006), y + 0.02, 0]}
                material={steel}
                castShadow
              >
                <boxGeometry args={[0.012, 0.035, c.length]} />
              </mesh>
              <mesh
                position={[0, y + 0.02, s * (c.length / 2 - 0.006)]}
                material={steel}
                castShadow
              >
                <boxGeometry args={[c.width, 0.035, 0.012]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-0.24, 0.24].flatMap((x) =>
        [-0.44, 0.44].map((z) => (
          <group key={`${x}-${z}`}>
            <mesh position={[x, 0.18, z]}>
              <cylinderGeometry args={[0.046, 0.046, 0.017, 16]} />
              <meshStandardMaterial color="#a6b8b8" roughness={0.6} />
            </mesh>
            <mesh position={[x, 0.152, z]} material={steel}>
              <cylinderGeometry args={[0.021, 0.021, 0.036, 12]} />
            </mesh>
            <mesh position={[x, 0.13, z]} material={steel}>
              <boxGeometry args={[0.072, 0.013, 0.075]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh
                key={s}
                position={[x + s * 0.021, 0.094, z + 0.02]}
                material={steel}
              >
                <boxGeometry args={[0.009, 0.07, 0.05]} />
              </mesh>
            ))}
            <mesh
              position={[x, 0.065, z + 0.02]}
              rotation={[0, Math.PI / 2, 0]}
              castShadow
              receiveShadow
            >
              <torusGeometry args={[0.049, 0.016, 8, 18]} />
              <meshStandardMaterial color="#4a5051" roughness={0.85} />
            </mesh>
            <mesh
              position={[x, 0.065, z + 0.02]}
              rotation={[0, 0, Math.PI / 2]}
              material={steel}
            >
              <cylinderGeometry args={[0.038, 0.038, 0.033, 16]} />
            </mesh>
            <mesh
              position={[x, 0.065, z + 0.02]}
              rotation={[0, 0, Math.PI / 2]}
              material={steel}
            >
              <cylinderGeometry args={[0.011, 0.011, 0.05, 10]} />
            </mesh>
            {z > 0.0 ? (
              <mesh
                position={[x, 0.138, z + 0.07]}
                material={steel}
                rotation={[-0.16, 0, 0]}
              >
                <boxGeometry args={[0.062, 0.012, 0.065]} />
              </mesh>
            ) : null}
          </group>
        )),
      )}
    </group>
  );
};
