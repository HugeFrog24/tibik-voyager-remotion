import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace, Quaternion, Vector3 } from "three";
import { random } from "remotion";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { westHallLayout, WEST_HALL } from "./westHallLayout";
import type { NeighborhoodData } from "./neighborhoodData";
import { aulaWorldPoint } from "./aulaLayout";
import { FoliagePlants, type FoliagePlant } from "./SchoolFoliage";
import { GLASS_MATERIAL } from "./glassMaterials";

const AlphabetBoard = ({ x, z }: { x: number; z: number }) => {
  const patterns = [
    1, 3, 9, 25, 17, 11, 27, 19, 10, 26, 5, 7, 13, 29, 21, 15, 31, 23, 14, 30,
    37, 39, 58, 45, 61, 53,
  ];
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1120;
    c.height = 1180;
    const t = c.getContext("2d")!;
    t.fillStyle = "#eeeedd";
    t.fillRect(0, 0, c.width, c.height);
    t.fillStyle = "#243a3e";
    t.font = "bold 34px Arial";
    t.fillText("Braille-Alphabet", 30, 46);
    t.font = "bold 40px Arial";
    t.textAlign = "center";
    for (let i = 0; i < 26; i++)
      t.fillText(
        String.fromCharCode(65 + i),
        ((-0.78 + (i % 7) * 0.245 + 0.039) / 1.76 + 0.5) * 1120,
        (0.5 - (0.56 - Math.floor(i / 7) * 0.39) / 1.79) * 1180,
      );
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group
      name="Raised-dot A–Z Braille alphabet teaching board"
      position={[x, WEST_HALL.boardY, z]}
      rotation={[0, Math.PI / 2, 0]}
    >
      <mesh>
        <boxGeometry
          args={[WEST_HALL.boardWidth, WEST_HALL.boardHeight, 0.055]}
        />
        <meshStandardMaterial color="#526e70" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[1.76, 1.79]} />
        <meshStandardMaterial map={map} roughness={0.8} />
      </mesh>
      {patterns.flatMap((pattern, i) =>
        [0, 1, 2, 3, 4, 5]
          .filter((n) => pattern & (1 << n))
          .map((n) => (
            <mesh
              key={`${i}-${n}`}
              castShadow
              receiveShadow
              position={[
                -0.78 + (i % 7) * 0.245 + Math.floor(n / 3) * 0.078,
                0.47 - Math.floor(i / 7) * 0.39 - (n % 3) * 0.078,
                0.045,
              ]}
            >
              <sphereGeometry args={[WEST_HALL.brailleRadius, 20, 12]} />
              <meshStandardMaterial color="#cf1f2c" roughness={0.36} />
            </mesh>
          )),
      )}
    </group>
  );
};
const Aquarium = ({ x, z }: { x: number; z: number }) => (
  <group name="Living aquarium in timber display cabinet" position={[x, 0, z]}>
    <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.58, 0.76, 1.65]} />
      <meshStandardMaterial color="#9e7d4d" roughness={0.65} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[0.298, 0.42, s * 0.405]}>
        <boxGeometry args={[0.018, 0.58, 0.76]} />
        <meshStandardMaterial color="#ad8c57" roughness={0.65} />
      </mesh>
    ))}
    <mesh position={[0.318, 0.46, 0]}>
      <boxGeometry args={[0.027, 0.16, 0.025]} />
      <meshStandardMaterial color="#c3cdc5" metalness={0.75} roughness={0.35} />
    </mesh>
    <mesh position={[0, 1.025, 0]}>
      <boxGeometry args={[0.55, 0.5, 1.57]} />
      <meshPhysicalMaterial
        {...GLASS_MATERIAL}
        color="#b9e2dd"
        roughness={0.08}
        transmission={0}
        transparent
        opacity={0.18}
        depthWrite={false}
        userData={{ reflectionSurface: true }}
        thickness={0.007}
      />
    </mesh>
    <mesh position={[0, 1.01, 0]}>
      <boxGeometry args={[0.51, 0.44, 1.53]} />
      <meshPhysicalMaterial
        color="#7bcbc2"
        transparent
        opacity={0.16}
        roughness={0.18}
        depthWrite={false}
      />
    </mesh>
    <mesh position={[0, 0.795, 0]}>
      <boxGeometry args={[0.51, 0.035, 1.53]} />
      <meshStandardMaterial color="#cbb782" roughness={0.95} />
    </mesh>
    {[0.765, 1.29].map((y) => (
      <mesh key={y} position={[0, y, 0]} castShadow>
        <boxGeometry args={[0.61, 0.045, 1.69]} />
        <meshStandardMaterial color="#4c6060" roughness={0.45} />
      </mesh>
    ))}
    {[-0.62, -0.3, 0.57].map((p, i) => (
      <group key={p} position={[-0.14, 0.81, p]}>
        {[0, 1, 2].map((n) => (
          <mesh
            key={n}
            position={[
              0.035 * Math.sin(n + i),
              0.08 + n * 0.062,
              0.03 * Math.cos(n),
            ]}
            rotation={[0.3 * n, 0, 0.45 * n]}
            scale={[0.035, 0.13, 0.025]}
          >
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={i % 2 ? "#3f7b50" : "#568d4c"} />
          </mesh>
        ))}
      </group>
    ))}
    {Array.from({ length: 8 }, (_, i) => (
      <group
        key={i}
        position={[
          (random(`fish-x-${i}`) - 0.5) * 0.24,
          0.9 + random(`fish-y-${i}`) * 0.23,
          (random(`fish-z-${i}`) - 0.5) * 1.25,
        ]}
        rotation={[0, i % 2 ? Math.PI : 0, 0]}
      >
        <mesh scale={[0.028, 0.034, 0.065]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial
            color={
              i % 3 === 0 ? "#dca03a" : i % 3 === 1 ? "#de6a3b" : "#9dafb0"
            }
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 0, -0.074]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.037, 0.04, 3]} />
          <meshStandardMaterial color={i % 2 ? "#ce7c3a" : "#d7b05b"} />
        </mesh>
        <mesh position={[0.025, 0.01, 0.035]}>
          <sphereGeometry args={[0.006, 8, 6]} />
          <meshStandardMaterial color="#243a3c" />
        </mesh>
      </group>
    ))}
    <pointLight
      position={[0, 1.24, 0]}
      intensity={0.6}
      distance={1.5}
      color="#ceeee0"
      decay={2}
    />
  </group>
);
const Rail = ({ a, b }: { a: number[]; b: number[] }) => {
  const p = new Vector3(...a),
    q = new Vector3(...b),
    dir = q.clone().sub(p);
  return (
    <mesh
      position={p.clone().add(q).multiplyScalar(0.5)}
      quaternion={new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        dir.clone().normalize(),
      )}
      castShadow
    >
      <cylinderGeometry args={[0.022, 0.022, dir.length(), 10]} />
      <meshStandardMaterial color="#758278" metalness={0.55} roughness={0.42} />
    </mesh>
  );
};

export const SchoolWestHallway = ({
  data,
  cutaway = false,
  lightsOn = false,
}: {
  data: NeighborhoodData;
  cutaway?: boolean;
  lightsOn?: boolean;
}) => {
  const h = useMemo(() => westHallLayout(data, cutaway), [data, cutaway]),
    r = h.r;
  const q = useMemo(
    () => new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), r.south),
    [r],
  );
  const rails = useMemo(() => {
    const list: { a: number[]; b: number[] }[] = [];
    for (const f of h.flights)
      for (const side of [-1, 1]) {
        const { z0, z1, y0, y1 } = f;
        const x = f.x + side * (h.lane / 2 - 0.045);
        list.push({ a: [x, y0 + 0.95, z0], b: [x, y1 + 0.95, z1] });
        for (let i = 0; i <= 3; i++) {
          const t = i / 3,
            y = y0 + (y1 - y0) * t,
            z = z0 + (z1 - z0) * t;
          list.push({ a: [x, y, z], b: [x, y + 0.95, z] });
        }
      }
    return list;
  }, [h]);
  const plants = useMemo<FoliagePlant[]>(
    () => [
      {
        id: "west-hall-potted-ficus",
        position: aulaWorldPoint(r, [
          h.west + 0.32,
          WEST_HALL.plant.potHeight - 0.02,
          WEST_HALL.plant.z,
        ]).toArray() as [number, number, number],
        height: WEST_HALL.plant.height,
        crownRadius: WEST_HALL.plant.crownRadius,
        color: "#4e8741",
        windScale: WEST_HALL.plant.windScale,
      },
    ],
    [r, h.west],
  );
  return (
    <>
      <group
        name="Geometry-fitted west hallway and south stair bay"
        position={r.origin}
        quaternion={q}
      >
        <FacadeBatch boxes={h.boxes} />
        <FacadeBatch boxes={h.tiles} />
        <FacadeBatch boxes={h.trim} />
        <group name="First-floor central ribbed Leitstreifen — stops before stairs">
          <FacadeBatch boxes={h.guidance} roughness={0.85} />
        </group>
        <FacadeBatch boxes={h.steps} />
        {rails.map((p, i) => (
          <Rail key={i} {...p} />
        ))}
        <Aquarium x={h.west + 0.32} z={WEST_HALL.aquariumZ} />
        <AlphabetBoard x={h.west + 0.035} z={WEST_HALL.boardZ} />
        <group
          name="White ceramic plant pot"
          position={[h.west + 0.32, 0, WEST_HALL.plant.z]}
        >
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.175, 0.48, 32, 1, true]} />
            <meshPhysicalMaterial
              color="#f2f4ee"
              roughness={0.3}
              clearcoat={0.18}
            />
          </mesh>
          <mesh
            position={[0, 0.47, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <torusGeometry args={[0.235, 0.022, 12, 32]} />
            <meshStandardMaterial color="#f1f3eb" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.455, 0]} receiveShadow>
            <cylinderGeometry args={[0.218, 0.218, 0.024, 24]} />
            <meshStandardMaterial color="#423b2a" roughness={1} />
          </mesh>
        </group>
        {!cutaway
          ? [-1, 3, 7, 11, 14].map((z) => (
              <group key={z} name="West hallway suspended fluorescent fitting">
                <mesh position={[h.center, WEST_HALL.height - 0.13, z]}>
                  <boxGeometry args={[1.5, 0.075, 0.16]} />
                  <meshStandardMaterial color="#c7ccc1" roughness={0.5} />
                </mesh>
                <mesh position={[h.center, WEST_HALL.height - 0.172, z]}>
                  <boxGeometry args={[1.4, 0.018, 0.12]} />
                  <meshStandardMaterial
                    color="#faf9e9"
                    emissive="#fff3d4"
                    emissiveIntensity={lightsOn ? 1.0 : 0}
                  />
                </mesh>
                {lightsOn ? (
                  <pointLight
                    position={[h.center, WEST_HALL.height - 0.28, z]}
                    intensity={7}
                    distance={6}
                    decay={2}
                    color="#fff3d9"
                  />
                ) : null}
              </group>
            ))
          : null}
      </group>
      <FoliagePlants
        plants={plants}
        name="West hallway indoor ficus — shared shader and deterministic wind"
      />
    </>
  );
};
