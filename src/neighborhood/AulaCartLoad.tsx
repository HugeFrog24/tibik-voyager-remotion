import { useEffect, useMemo } from "react";
import { random } from "remotion";
import {
  LatheGeometry,
  MeshStandardMaterial,
  type MeshPhysicalMaterial,
  Vector2,
} from "three";

const jitter = (seed: string, extent: number) => (random(seed) - 0.5) * extent;
/** Sparse seeded arrangement: looks used, stable across frame order and renders. */
export const TrolleyCrockery = ({ steel }: { steel: MeshPhysicalMaterial }) => {
  const model = useMemo(() => {
    const lathe = (points: number[][]) =>
      new LatheGeometry(
        points.map((p) => new Vector2(p[0], p[1])),
        32,
      );
    return {
      white: new MeshStandardMaterial({
        color: "#f6f7f4",
        roughness: 0.24,
        metalness: 0,
      }),
      plate: lathe([
        [0, 0],
        [0.065, 0],
        [0.083, 0.004],
        [0.103, 0.013],
        [0.108, 0.019],
        [0.104, 0.022],
        [0.084, 0.013],
        [0.063, 0.009],
        [0, 0.009],
      ]),
      bowl: lathe([
        [0, 0],
        [0.032, 0],
        [0.05, 0.006],
        [0.075, 0.035],
        [0.094, 0.069],
        [0.095, 0.075],
        [0.089, 0.075],
        [0.071, 0.038],
        [0.043, 0.014],
        [0, 0.012],
      ]),
      cup: lathe([
        [0, 0],
        [0.027, 0],
        [0.033, 0.006],
        [0.04, 0.077],
        [0.041, 0.084],
        [0.036, 0.084],
        [0.035, 0.076],
        [0.028, 0.011],
        [0, 0.01],
      ]),
    };
  }, []);
  useEffect(
    () => () => {
      model.white.dispose();
      model.plate.dispose();
      model.bowl.dispose();
      model.cup.dispose();
    },
    [model],
  );
  const plateStack = (x: number, y: number, z: number, n: number, id: string) =>
    Array.from({ length: n }, (_, i) => (
      <mesh
        key={`${id}-${i}`}
        geometry={model.plate}
        material={model.white}
        position={[
          x + jitter(`${id}-${i}-x`, 0.009),
          y + i * 0.012,
          z + jitter(`${id}-${i}-z`, 0.009),
        ]}
        castShadow
        receiveShadow
      />
    ));
  const cup = (x: number, y: number, z: number, yaw: number, id: string) => (
    <group
      key={id}
      position={[x + jitter(id + "x", 0.025), y, z + jitter(id + "z", 0.03)]}
      rotation={[0, yaw + random(id) * Math.PI * 2, 0]}
    >
      <mesh
        geometry={model.cup}
        material={model.white}
        castShadow
        receiveShadow
      />
      <mesh position={[0.047, 0.046, 0]} material={model.white} castShadow>
        <torusGeometry args={[0.025, 0.0045, 8, 20]} />
      </mesh>
    </group>
  );
  return (
    <group name="White plates, bowls, cups and cutlery on the small trolley">
      {plateStack(
        -0.1,
        0.844,
        -0.23,
        2 + Math.floor(random("top-plates") * 2),
        "top-left",
      )}
      {plateStack(0.12, 0.844, 0.25, 1, "loose-top")}
      {cup(0.12, 0.844, -0.08, 0, "cup-top-a")}
      {cup(-0.1, 0.844, 0.26, 0, "cup-top-b")}
      {[
        [0.05, 0.549, 0.2, 1 + Math.floor(random("middle-bowls") * 2)],
        [-0.11, 0.253, -0.21, 1],
      ].flatMap(([x, y, z, n], j) =>
        Array.from({ length: n }, (_, i) => (
          <mesh
            key={`bowl-${j}-${i}`}
            geometry={model.bowl}
            material={model.white}
            position={[
              x + jitter(`bowl-${j}-${i}-x`, 0.016),
              y + i * 0.025,
              z + jitter(`bowl-${j}-${i}-z`, 0.022),
            ]}
            castShadow
            receiveShadow
          />
        )),
      )}
      {plateStack(
        0.07,
        0.253,
        0.2,
        2 + Math.floor(random("lower-plates") * 3),
        "lower",
      )}
      {cup(-0.11, 0.549, -0.23, 0, "cup-middle")}
      <group
        name="Loose cutlery in shallow tray"
        position={[0.13, 0.551, -0.21]}
        rotation={[0, 0.045, 0]}
      >
        <mesh material={steel}>
          <boxGeometry args={[0.17, 0.008, 0.3]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.083, 0.014, 0]} material={steel}>
              <boxGeometry args={[0.005, 0.028, 0.3]} />
            </mesh>
            <mesh position={[0, 0.014, s * 0.148]} material={steel}>
              <boxGeometry args={[0.17, 0.028, 0.005]} />
            </mesh>
          </group>
        ))}
        {[0, 1, 2, 3, 4].map((n) => {
          const k = n % 3;
          return (
            <group
              key={n}
              position={[
                jitter(`cutlery-${n}-x`, 0.065),
                0.016 + n * 0.003,
                jitter(`cutlery-${n}-z`, 0.065),
              ]}
              rotation={[0, jitter(`cutlery-${n}-yaw`, 0.9), 0]}
            >
              <mesh position={[0, 0, -0.013]} material={steel}>
                <boxGeometry args={[0.005, 0.003, 0.12]} />
              </mesh>
              {k === 0 ? (
                <mesh
                  position={[0, 0, 0.06]}
                  scale={[0.012, 0.003, 0.021]}
                  material={steel}
                >
                  <sphereGeometry args={[1, 14, 8]} />
                </mesh>
              ) : null}
              {k === 1 ? (
                <group>
                  <mesh position={[0, 0, 0.052]} material={steel}>
                    <boxGeometry args={[0.015, 0.002, 0.013]} />
                  </mesh>
                  {[-1.5, -0.5, 0.5, 1.5].map((t) => (
                    <mesh
                      key={t}
                      position={[t * 0.004, 0, 0.067]}
                      material={steel}
                    >
                      <boxGeometry args={[0.002, 0.002, 0.02]} />
                    </mesh>
                  ))}
                </group>
              ) : null}
              {k === 2 ? (
                <mesh position={[0.002, 0, 0.051]} material={steel}>
                  <boxGeometry args={[0.01, 0.002, 0.047]} />
                </mesh>
              ) : null}
            </group>
          );
        })}
      </group>
    </group>
  );
};

export const RackServingTrays = ({
  steel,
}: {
  steel: MeshPhysicalMaterial;
}) => (
  <group name="Serving trays tucked into selected rack levels">
    {Array.from({ length: 20 }, (_, i) => i)
      .filter((level) => random(`aula-rack-occupancy-${level}`) > 0.6)
      .map((level) => (
        <group
          key={level}
          position={[
            jitter(`tray-${level}-x`, 0.004),
            0.301 + level * 0.064,
            jitter(`tray-${level}-slide`, 0.065),
          ]}
          rotation={[0, jitter(`tray-${level}-yaw`, 0.01), 0]}
        >
          <mesh material={steel} castShadow receiveShadow>
            <boxGeometry args={[0.5, 0.004, 0.43]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.246, 0.007, 0]} material={steel}>
                <boxGeometry args={[0.008, 0.014, 0.43]} />
              </mesh>
              <mesh position={[0, 0.007, s * 0.211]} material={steel}>
                <boxGeometry args={[0.5, 0.014, 0.008]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
  </group>
);
