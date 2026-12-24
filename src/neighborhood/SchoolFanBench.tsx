import { useEffect, useMemo } from "react";
import {
  FAN_BENCH,
  fanBenchLayout,
  reservedFanBedPolygon,
} from "./fanBenchLayout";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { applyAulaCellarCut } from "./aulaCellarLayout";

export const SchoolFanBench = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => fanBenchLayout(data), [data]);
  const ground = useMemo(
    () => ({
      dirt: groundSurfaceGeometry(
        data,
        [
          {
            polygon: [
              [-16.2, 0.45],
              [-8.45, 0.45],
              [-8.45, 5.99],
              [-16.2, 5.99],
            ],
            color: "#776b50",
            pitch: [0.2, 0.2],
            gap: 0,
          },
        ],
        0.004,
        0.008,
      ),
      bed: groundSurfaceGeometry(
        data,
        [
          {
            polygon: reservedFanBedPolygon(),
            color: "#514b36",
            pitch: [0.18, 0.18],
            gap: 0,
          },
        ],
        0.008,
        0.009,
      ),
    }),
    [data],
  );
  useEffect(
    () => () => {
      ground.dirt.dispose();
      ground.bed.dispose();
    },
    [ground],
  );
  const [x, z] = FAN_BENCH.center,
    top = model.base + FAN_BENCH.stumpHeight;
  return (
    <group name="Four stepped fan bench arms around a cut tree trunk, with reserved planting square">
      <mesh geometry={ground.dirt} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} customProgramCacheKey={()=>"aula-cellar-dirt-v1"} onBeforeCompile={shader=>applyAulaCellarCut(shader,data)}/>
      </mesh>
      <mesh geometry={ground.bed} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <FacadeBatch boxes={model.boxes} />
      <mesh
        position={[x, model.base + FAN_BENCH.stumpHeight / 2 - 0.025, z]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry
          args={[0.2, 0.25, FAN_BENCH.stumpHeight + 0.05, 15]}
        />
        <meshStandardMaterial color="#70553b" roughness={1} />
      </mesh>
      <mesh position={[x, top + 0.001, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial color="#b39466" roughness={0.96} />
      </mesh>
      {[0.045, 0.085, 0.13, 0.175].map((r) => (
        <mesh
          key={r}
          position={[x, top + 0.002, z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[r - 0.002, r + 0.002, 32]} />
          <meshStandardMaterial color="#876e48" roughness={1} />
        </mesh>
      ))}
      {Array.from({ length: 13 }, (_, i) => {
        const a = (i / 13) * Math.PI * 2,
          r = 0.224;
        return (
          <mesh
            key={i}
            position={[
              x + Math.cos(a) * r,
              model.base + 0.88,
              z + Math.sin(a) * r,
            ]}
            castShadow
          >
            <cylinderGeometry args={[0.006, 0.011, 1.65, 5]} />
            <meshStandardMaterial
              color={i % 2 ? "#806044" : "#5f4935"}
              roughness={1}
            />
          </mesh>
        );
      })}
      {model.supports.map((s, i) => (
        <mesh key={i} position={s.position} castShadow receiveShadow>
          <cylinderGeometry args={[s.radius * 0.84, s.radius, s.height, 8]} />
          <meshStandardMaterial color="#786044" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};
