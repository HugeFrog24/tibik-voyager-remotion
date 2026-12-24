import { useEffect, useMemo } from "react";
import {
  CurvePath,
  LineCurve3,
  QuadraticBezierCurve3,
  TubeGeometry,
  Vector3,
} from "three";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import type { FacadeBox } from "./sceneTypes.ts";
import { AULA_SERVICE, type AulaRegistration } from "./aulaLayout";
import { AULA_KITCHEN as K } from "./aulaKitchenLayout";

const Steel = ({
  position,
  size,
  roughness = 0.28,
  color = "#91a1a8",
}: {
  position: [number, number, number];
  size: [number, number, number];
  roughness?: number;
  color?: string;
}) => (
  <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshPhysicalMaterial
      color={color}
      metalness={0.88}
      roughness={roughness}
      envMapIntensity={0.6}
      userData={{ reflectionSurface: true }}
    />
  </mesh>
);
const Pan = ({
  x,
  z,
  w,
  d,
  y = 0.935,
  lid = false,
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  y?: number;
  lid?: boolean;
}) => (
  <group name="Recessed aluminium gastronorm pan">
    <Steel
      position={[x, y - 0.09, z]}
      size={[w, 0.025, d]}
      color="#8d9da2"
      roughness={0.36}
    />
    {[-1, 1].map((s) => (
      <group key={s}>
        <Steel
          position={[x + (s * w) / 2, y - 0.035, z]}
          size={[0.012, 0.12, d]}
        />
        <Steel
          position={[x, y - 0.035, z + (s * d) / 2]}
          size={[w, 0.12, 0.012]}
        />
        <Steel
          position={[x + s * (w / 2 + 0.009), y + 0.028, z]}
          size={[0.032, 0.012, d + 0.05]}
        />
        <Steel
          position={[x, y + 0.028, z + s * (d / 2 + 0.009)]}
          size={[w + 0.05, 0.012, 0.032]}
        />
      </group>
    ))}
    {lid ? (
      <group>
        <Steel position={[x, y + 0.04, z]} size={[w + 0.03, 0.012, d + 0.03]} />
        <Steel position={[x, y + 0.066, z]} size={[0.17, 0.028, 0.018]} />
      </group>
    ) : null}
  </group>
);
const Faucet = () => {
  const tube = useMemo(() => {
    const p = (y: number, z: number) => new Vector3(K.wash.x - 0.29, y, z),
      z = K.sink.z;
    const c = new CurvePath<Vector3>();
    c.add(new LineCurve3(p(0.94, z - 0.2), p(1.3, z - 0.2)));
    c.add(
      new QuadraticBezierCurve3(p(1.3, z - 0.2), p(1.48, z - 0.2), p(1.48, z)),
    );
    c.add(
      new QuadraticBezierCurve3(
        p(1.48, z),
        p(1.48, z + 0.16),
        p(1.33, z + 0.16),
      ),
    );
    return new TubeGeometry(c, 36, 0.018, 10, false);
  }, []);
  useEffect(() => () => tube.dispose(), [tube]);
  return (
    <group name="Industrial gooseneck mixer tap">
      <mesh geometry={tube} castShadow>
        <meshPhysicalMaterial
          color="#d1dade"
          metalness={0.95}
          roughness={0.18}
          userData={{ reflectionSurface: true }}
        />
      </mesh>
      <Steel
        position={[K.wash.x - 0.29, 1.0, K.sink.z - 0.2]}
        size={[0.11, 0.035, 0.04]}
      />
      <Steel
        position={[K.wash.x - 0.23, 1.04, K.sink.z - 0.2]}
        size={[0.025, 0.1, 0.025]}
      />
    </group>
  );
};

/** Permanent room contents, shared by in-school model and all kitchen inspections. */
export const AulaKitchen = ({
  room: r,
  lightsOn,
  cutaway,
}: {
  room: AulaRegistration;
  lightsOn: boolean;
  cutaway: boolean;
}) => {
  const staff = AULA_SERVICE.room;
  const tiles = useMemo(() => {
    const boxes: FacadeBox[] = [],
      east = r.width - staff.eastInset;
    for (let x = staff.west; x < east; x += K.tile)
      for (let z = staff.back; z < staff.front; z += K.tile) {
        const w = Math.min(K.tile, east - x),
          d = Math.min(K.tile, staff.front - z);
        boxes.push({
          position: [x + w / 2, -0.001, z + d / 2],
          scale: [w - 0.004, 0.014, d - 0.004],
          color:
            (Math.round((x - staff.west) / K.tile) +
              Math.round((z - staff.back) / K.tile)) %
              4 ===
            0
              ? "#e3e9e9"
              : "#f1f5f4",
        });
      }
    // Glazed white ceramic rear/side wall tiles with actual grout gaps.
    for (let y = 0.15; y < 1.78; y += 0.3) {
      for (let x = staff.west; x < east; x += 0.4) {
        const w = Math.min(0.4, east - x);
        if (
          x + w > K.backstage.openingX - K.backstage.openingWidth / 2 &&
          x < K.backstage.openingX + K.backstage.openingWidth / 2
        )
          continue;
        boxes.push({
          position: [x + w / 2, y, staff.back + 0.006],
          scale: [w - 0.003, 0.297, 0.014],
          color: "#edf4f3",
        });
      }
      for (const x of [staff.west + 0.006, east - 0.006])
        for (let z = staff.back; z < staff.front; z += 0.4) {
          const d = Math.min(0.4, staff.front - z);
          if (
            x > east - 0.03 &&
            z + d >
              AULA_SERVICE.corridorDoor.z -
                AULA_SERVICE.corridorDoor.width / 2 &&
            z <
              AULA_SERVICE.corridorDoor.z + AULA_SERVICE.corridorDoor.width / 2
          )
            continue;
          boxes.push({
            position: [x, y, z + d / 2],
            scale: [0.014, 0.297, d - 0.003],
            color: "#edf4f3",
          });
        }
    }
    return boxes;
  }, [r, staff]);
  const sink = K.sink,
    wash = K.wash,
    trays = K.trays;
  return (
    <group name="Personnel kitchen — sterile white ceramic and brushed stainless steel">
      <FacadeBatch boxes={tiles} />
      {/* Sanitizable gray coved skirting. */}
      {[
        [staff.west, K.backstage.openingX - K.backstage.openingWidth / 2],
        [
          K.backstage.openingX + K.backstage.openingWidth / 2,
          r.width - staff.eastInset,
        ],
      ].map(([a, b], i) => (
        <Steel
          key={i}
          position={[(a + b) / 2, 0.065, staff.back + 0.018]}
          size={[b - a, 0.13, 0.035]}
          roughness={0.48}
        />
      ))}
      {/* Two independent north–south runs leave the sketch's broad middle aisle. */}
      {[wash, trays].map((c, i) => (
        <group
          key={i}
          name={
            i === 0
              ? "Washing and dishwasher counter"
              : "Three-pan food service counter"
          }
        >
          <Steel
            position={[c.x, 0.14, c.z]}
            size={[c.width - 0.08, 0.1, c.length - 0.05]}
            color="#86959b"
          />
          {[-1, 1].flatMap((a) =>
            [-1, 1].map((b) => (
              <Steel
                key={`${a}-${b}`}
                position={[
                  c.x + a * (c.width / 2 - 0.065),
                  0.085,
                  c.z + b * (c.length / 2 - 0.065),
                ]}
                size={[0.05, 0.17, 0.05]}
              />
            )),
          )}
          <Steel
            position={[c.x - c.width / 2 + 0.018, 0.52, c.z]}
            size={[0.035, 0.7, c.length]}
          />
          <Steel
            position={[c.x + c.width / 2 - 0.018, 0.52, c.z]}
            size={[0.035, 0.7, c.length]}
          />
          {[-1, 1].map((s) => (
            <Steel
              key={s}
              position={[c.x, 0.52, c.z + s * (c.length / 2 - 0.018)]}
              size={[c.width, 0.7, 0.035]}
            />
          ))}
        </group>
      ))}
      {/* Worktop is cut around the sink; the bowl is genuinely recessed. */}
      {[-1, 1].map((s) => (
        <Steel
          key={s}
          position={[
            wash.x + s * (sink.width / 2 + (wash.width - sink.width) / 4),
            wash.height,
            sink.z,
          ]}
          size={[(wash.width - sink.width) / 2, 0.045, sink.length + 0.02]}
        />
      ))}
      {[
        { a: wash.z - wash.length / 2, b: sink.z - sink.length / 2 },
        { a: sink.z + sink.length / 2, b: wash.z + wash.length / 2 },
      ].map((q, i) => (
        <Steel
          key={i}
          position={[wash.x, wash.height, (q.a + q.b) / 2]}
          size={[wash.width, 0.045, q.b - q.a]}
        />
      ))}
      <Pan x={wash.x} z={sink.z} w={sink.width} d={sink.length} y={0.895} />
      <mesh position={[wash.x, 0.819, sink.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.018, 0.029, 20]} />
        <meshStandardMaterial color="#41535a" metalness={0.7} roughness={0.3} />
      </mesh>
      <Faucet />
      {/* Integrated dishwasher faces the center aisle. */}
      <Steel
        position={[wash.x, 0.49, K.dishwasher.z]}
        size={[wash.width - 0.05, 0.64, K.dishwasher.length]}
      />
      <Steel
        position={[wash.x + wash.width / 2 + 0.006, 0.49, K.dishwasher.z]}
        size={[0.023, 0.58, 0.56]}
        roughness={0.35}
      />
      <mesh position={[wash.x + wash.width / 2 + 0.023, 0.778, K.dishwasher.z]}>
        <boxGeometry args={[0.012, 0.085, 0.56]} />
        <meshStandardMaterial color="#29363c" />
      </mesh>
      <mesh
        position={[
          wash.x + wash.width / 2 + 0.032,
          0.778,
          K.dishwasher.z - 0.12,
        ]}
      >
        <boxGeometry args={[0.009, 0.03, 0.13]} />
        <meshStandardMaterial
          color="#7cbdc0"
          emissive="#629b9e"
          emissiveIntensity={0.25}
        />
      </mesh>
      <Steel
        position={[wash.x + wash.width / 2 + 0.045, 0.67, K.dishwasher.z]}
        size={[0.065, 0.028, 0.4]}
      />
      {/* Drainer ribs beyond dishwasher. */}
      {Array.from({ length: 7 }, (_, i) => (
        <Steel
          key={i}
          position={[wash.x, 0.937, -3.22 + i * 0.04]}
          size={[0.55, 0.008, 0.013]}
          roughness={0.38}
        />
      ))}
      {/* Surround strips leave three real rectangular food-pan wells. */}
      {[-1, 1].map((s) => (
        <Steel
          key={s}
          position={[trays.x + s * 0.325, trays.height, trays.z]}
          size={[0.11, 0.045, trays.length]}
        />
      ))}
      {[-3.65, -2.86, -2.08, -1.31].map((z) => (
        <Steel
          key={z}
          position={[trays.x, trays.height, z]}
          size={[0.56, 0.045, 0.11]}
        />
      ))}
      {[-3.26, -2.48, -1.7].map((z, i) => (
        <Pan
          key={z}
          x={trays.x}
          z={z}
          w={0.5}
          d={0.65}
          y={0.916}
          lid={i === 0}
        />
      ))}
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Steel
            position={[
              trays.x - trays.width / 2 - 0.008,
              0.51,
              -3.27 + i * 0.78,
            ]}
            size={[0.022, 0.65, 0.75]}
            roughness={0.38}
          />
          <Steel
            position={[
              trays.x - trays.width / 2 - 0.047,
              0.73,
              -3.27 + i * 0.78,
            ]}
            size={[0.06, 0.024, 0.3]}
          />
        </group>
      ))}
      {/* Clean utensils and storage: restrained, no event props or invented branding. */}
      <Steel
        position={[staff.west + 0.2, 1.54, -2.6]}
        size={[0.38, 0.035, 2.1]}
      />
      <Steel
        position={[staff.west + 0.2, 1.94, -2.6]}
        size={[0.38, 0.035, 2.1]}
      />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[staff.west + 0.2, 1.566 + i * 0.018, -2.15]}>
          <cylinderGeometry args={[0.12, 0.12, 0.016, 28]} />
          <meshStandardMaterial color="#f6f9fa" roughness={0.19} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[staff.west + 0.2, 1.64, -2.6 - i * 0.22]}>
          <cylinderGeometry args={[0.055, 0.044, 0.16, 24]} />
          <meshStandardMaterial color="#f6f9fa" roughness={0.22} />
        </mesh>
      ))}
      <group
        name="Tall white commercial refrigerator"
        position={[K.fridge.x, 0, K.fridge.z]}
      >
        <mesh position={[0, K.fridge.height / 2, 0]} castShadow receiveShadow>
          <boxGeometry
            args={[K.fridge.depth, K.fridge.height, K.fridge.width]}
          />
          <meshStandardMaterial color="#dce4e2" roughness={0.32} />
        </mesh>
        {[
          { y: 0.77, h: 1.26 },
          { y: 1.7, h: 0.56 },
        ].map((q, i) => (
          <group key={i}>
            <mesh position={[K.fridge.depth / 2 + 0.008, q.y, 0]}>
              <boxGeometry
                args={[0.022, q.h + 0.025, K.fridge.width - 0.025]}
              />
              <meshStandardMaterial color="#607274" roughness={0.55} />
            </mesh>
            <mesh position={[K.fridge.depth / 2 + 0.027, q.y, 0]} castShadow>
              <boxGeometry args={[0.035, q.h, K.fridge.width - 0.05]} />
              <meshStandardMaterial color="#f0f3f0" roughness={0.26} />
            </mesh>
            <Steel
              position={[K.fridge.depth / 2 + 0.09, q.y - 0.03, 0.25]}
              size={[0.07, 0.3, 0.025]}
            />
          </group>
        ))}
        <Steel
          position={[K.fridge.depth / 2 + 0.02, 0.08, 0]}
          size={[0.035, 0.12, K.fridge.width - 0.06]}
          roughness={0.45}
        />
        {Array.from({ length: 8 }, (_, i) => (
          <mesh
            key={i}
            position={[K.fridge.depth / 2 + 0.04, 0.08, -0.27 + i * 0.075]}
          >
            <boxGeometry args={[0.005, 0.055, 0.015]} />
            <meshStandardMaterial color="#3d5053" />
          </mesh>
        ))}
      </group>
      {/* Flush floor drain, narrow dark grille rather than a black floor hole. */}
      <Steel position={[7.65, 0.017, -2.7]} size={[0.26, 0.01, 0.26]} />
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[7.65 - 0.105 + i * 0.035, 0.023, -2.7]}>
          <boxGeometry args={[0.013, 0.004, 0.21]} />
          <meshStandardMaterial color="#55666a" />
        </mesh>
      ))}
      {!cutaway
        ? [6.8, 9.25].map((x) => (
            <group key={x}>
              <mesh position={[x, 2.145, -2.2]}>
                <boxGeometry args={[0.22, 0.035, 1.25]} />
                <meshStandardMaterial
                  color="#f6ffff"
                  emissive="#edfaff"
                  emissiveIntensity={lightsOn ? 0.6 : 0}
                />
              </mesh>
              {lightsOn ? (
                <pointLight
                  position={[x, 1.98, -2.2]}
                  color="#edfaff"
                  intensity={4.5}
                  distance={5}
                  decay={2}
                />
              ) : null}
            </group>
          ))
        : null}
    </group>
  );
};
