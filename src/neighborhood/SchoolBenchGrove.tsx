import { groundRectangle } from "./sceneGeometry";
import { useEffect, useMemo } from "react";
import { FoliagePlants, type FoliagePlant } from "./SchoolFoliage";
import { BENCH_GROVE, benchGroveLayout } from "./benchGroveLayout";
import { groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";
import { FacadeBatch } from "./SchoolCourtyardFacades";

export const SchoolBenchGrove = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => benchGroveLayout(data), [data]);
  const plants = useMemo(
    () =>
      [
        ...model.trees.map((t, i) => ({
          id: `grove-tree-${i}`,
          position: t.position,
          height: t.height,
          crownRadius: 2.8,
        })),
        ...model.foliage.slice(model.trees.length * 8).map((f, i) => ({
          id: `grove-hedge-${i}`,
          position: [f.position[0], f.position[1] - f.scale[1], f.position[2]],
          height: f.scale[1] * 2,
          crownRadius: Math.max(f.scale[0], f.scale[2]),
          color: f.color,
          shrub: true,
        })),
      ] as FoliagePlant[],
    [model],
  );
  const dirt = useMemo(() => {
    const [, z] = BENCH_GROVE.center;
    const rect = groundRectangle;
    return groundSurfaceGeometry(
      data,
      [
        BENCH_GROVE.bushOutline,
        rect(-2.7, 3, z - 0.65, z + 0.65),
        rect(19.5, 22.2, z - 0.65, z + 0.65),
      ].map((polygon) => ({
        polygon,
        color: "#807458",
        pitch: [0.18, 0.18] as const,
        gap: 0,
      })),
      0.005,
      0.014,
    );
  }, [data]);
  useEffect(() => () => dirt.dispose(), [dirt]);
  return (
    <group name="Tree-covered dirt bench grove, open east and west">
      <mesh geometry={dirt} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <FacadeBatch boxes={model.boxes} />
      <FoliagePlants
        plants={plants}
        name="Pentagonal grove hedge and six tree canopies"
      />
    </group>
  );
};
