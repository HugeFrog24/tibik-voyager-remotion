import { groundRectangle } from "./sceneGeometry";
import { useEffect, useMemo } from "react";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { themePathStrip } from "./schoolPathTheme";

/** User-marked ground instrument: 9 silver keys, flush rather than a platform. */
const GROUND_BELLS = {
  center: [-8.8, 31.8] as const,
  size: 1.8,
  drainWidth: 0.14,
  hedge: [
    [-11.0, 31.6],
    [-14.0, 31.6],
    [-14.0, 34.7],
  ] as const,
  extraHedge: [
    [-6.6, 31.6],
    [-3.6, 31.6],
    [-3.6, 34.7],
  ] as const,
  hedgeHeight: 0.85,
};
export const SchoolGroundBells = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => {
    const [x, z] = GROUND_BELLS.center,
      s = GROUND_BELLS.size,
      w = GROUND_BELLS.drainWidth;
    const rect = groundRectangle;
    const keyPatches = Array.from({ length: 9 }, (_, i) => {
      const a = i % 3,
        b = Math.floor(i / 3),
        x0 = x - s / 2 + (a * s) / 3,
        z0 = z - s / 2 + (b * s) / 3;
      return {
        polygon: rect(
          x0 + 0.006,
          x0 + s / 3 - 0.006,
          z0 + 0.006,
          z0 + s / 3 - 0.006,
        ),
        color: i % 3 === 0 ? "#aebbbb" : "#bec7c7",
        pitch: [10, 10] as const,
        gap: 0,
      };
    });
    const grates: {
      polygon: [number, number][];
      color: string;
      pitch: readonly [number, number];
      gap: number;
    }[] = [];
    for (let i = 0; i < 48; i++) {
      const t = -s / 2 - w + (i * (s + 2 * w)) / 48;
      for (const sign of [-1, 1]) {
        grates.push({
          polygon: rect(
            x + t,
            x + t + 0.025,
            z + sign * (s / 2 + w / 2) - w / 2,
            z + sign * (s / 2 + w / 2) + w / 2,
          ),
          color: "#a1aca9",
          pitch: [10, 10],
          gap: 0,
        });
        grates.push({
          polygon: rect(
            x + sign * (s / 2 + w / 2) - w / 2,
            x + sign * (s / 2 + w / 2) + w / 2,
            z + t,
            z + t + 0.025,
          ),
          color: "#a1aca9",
          pitch: [10, 10],
          gap: 0,
        });
      }
    }
    const leaves: {
      position: [number, number, number];
      scale: [number, number, number];
      color: string;
    }[] = [];
    for (const h of [GROUND_BELLS.hedge, GROUND_BELLS.extraHedge])
      for (let segment = 0; segment < h.length - 1; segment++) {
        const a = h[segment],
          b = h[segment + 1],
          length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let i = 0; i <= Math.ceil(length / 0.25); i++) {
          const t = i / Math.ceil(length / 0.25),
            px = a[0] + t * (b[0] - a[0]),
            pz = a[1] + t * (b[1] - a[1]),
            y = terrainSurfaceHeight(data, px, pz);
          for (let l = 0; l < 4; l++)
            leaves.push({
              position: [
                px + (groundNoise(i, l) - 0.5) * 0.24,
                y + 0.28 + l * 0.13,
                pz + (groundNoise(i + 7, l) - 0.5) * 0.24,
              ],
              scale: [0.31, 0.27, 0.31],
              color: (i + l) % 3 === 0 ? "#627a47" : "#526f40",
            });
        }
      }
    return {
      keys: groundSurfaceGeometry(data, keyPatches, 0.003),
      grates: groundSurfaceGeometry(data, grates, 0.003),
      recess: groundSurfaceGeometry(
        data,
        [
          {
            polygon: rect(
              x - s / 2 - w,
              x + s / 2 + w,
              z - s / 2 - w,
              z + s / 2 + w,
            ),
            color: "#39423b",
            pitch: [10, 10],
            gap: 0,
          },
        ],
        0.001,
      ),
      paving: groundSurfaceGeometry(
        data,
        [
          {
            polygon: rect(x - 1.6, x + 1.6, z - 1.6, z + 1.6),
            color: "#92988a",
            pitch: [0.42, 0.42],
            gap: 0.007,
          },
          {
            polygon: rect(x - 0.65, x + 0.65, 27.7, z - 1.6),
            color: "#92988a",
            pitch: [0.42, 0.42],
            gap: 0.007,
          },
          ...[
            rect(-7.5, -2.7, 30.7, 31.25),
            rect(-7.5, -2.7, 35.05, 35.6),
            rect(-7.5, -6.95, 31.25, 35.05),
            rect(-3.25, -2.7, 31.25, 35.05),
          ].map((polygon) => ({
            polygon,
            color: "#92988a",
            pitch: [0.42, 0.42] as const,
            gap: 0.007,
          })),
        ].flatMap((patch) => themePathStrip(patch.polygon)),
        0.0005,
      ),
      grass: groundSurfaceGeometry(
        data,
        [
          rect(-14.35, -10.65, 31.25, 35.05),
          rect(-6.95, -3.25, 31.25, 35.05),
        ].map((polygon) => ({
          polygon,
          color: "#6a8050",
          pitch: [0.6, 0.6] as const,
          gap: 0,
        })),
        0.003,
      ),
      leaves,
    };
  }, [data]);
  useEffect(
    () => () => {
      model.keys.dispose();
      model.grates.dispose();
      model.recess.dispose();
      model.paving.dispose();
      model.grass.dispose();
    },
    [model],
  );
  return (
    <group name="Nine flush ground bells, two L hedges and snug rectangular paving">
      <mesh geometry={model.paving} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} />
      </mesh>
      <mesh geometry={model.grass} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh geometry={model.recess} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.94} />
      </mesh>
      <mesh geometry={model.keys} receiveShadow>
        <meshPhysicalMaterial
          vertexColors
          metalness={0.68}
          roughness={0.25}
          clearcoat={0.25}
          clearcoatRoughness={0.18}
        />
      </mesh>
      <mesh geometry={model.grates} receiveShadow>
        <meshStandardMaterial vertexColors metalness={0.55} roughness={0.43} />
      </mesh>
      {model.leaves.map((l, i) => (
        <mesh
          key={i}
          position={l.position}
          scale={l.scale}
          castShadow
          receiveShadow
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={l.color} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};
