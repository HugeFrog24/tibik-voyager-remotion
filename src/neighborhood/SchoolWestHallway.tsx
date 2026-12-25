import {
  BRAILLE_ALPHABET,
  BRAILLE_BOARD_YAW,
  brailleBoardCell,
  brailleBoardDots,
} from "./brailleAlphabet";
import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace, Quaternion, Vector3 } from "three";
import { SchoolAquarium } from "./SchoolAquarium";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { westHallLayout, WEST_HALL } from "./westHallLayout";
import type { NeighborhoodData } from "./neighborhoodData";
import { aulaWorldPoint } from "./aulaLayout";
import { FoliagePlants, type FoliagePlant } from "./SchoolFoliage";

const AlphabetBoard = ({ x, z }: { x: number; z: number }) => {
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
    BRAILLE_ALPHABET.forEach((cell, i) => {
      const p = brailleBoardCell(i);
      t.fillText(
        cell.letter,
        (p.labelX / 1.76 + 0.5) * 1120,
        (0.5 - p.labelY / 1.79) * 1180,
      );
    });
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group
      name="Raised-dot A–Z Braille alphabet teaching board"
      position={[x, WEST_HALL.boardY, z]}
      rotation={[0, BRAILLE_BOARD_YAW, 0]}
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
      {BRAILLE_ALPHABET.flatMap((cell, i) =>
        brailleBoardDots(i).map((dot) => (
          <mesh
            key={`${cell.letter}-${dot.number}`}
            castShadow
            receiveShadow
            position={dot.position}
          >
            <sphereGeometry args={[WEST_HALL.brailleRadius, 20, 12]} />
            <meshStandardMaterial color="#cf1f2c" roughness={0.36} />
          </mesh>
        )),
      )}
    </group>
  );
};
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
        <SchoolAquarium x={h.west + 0.32} z={WEST_HALL.aquariumZ} />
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
