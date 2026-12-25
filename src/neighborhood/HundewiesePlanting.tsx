import { useEffect, useMemo } from "react";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import type { NeighborhoodData } from "./neighborhoodData";
import { hundewieseLayout } from "./hundewieseLayout";
import { FoliagePlants } from "./SchoolFoliage";
import { MeadowFlowers } from "./MeadowFlowers";

/** New user-designed planting, confined to the separate mapped eastern fence.
 * Shared generated planting layer; no changes to source trees or DGM samples. */
export const HundewiesePlanting = ({ data }: { data: NeighborhoodData }) => {
  const layout = useMemo(() => hundewieseLayout(data), [data]);
  const plants = useMemo(() => [...layout.trees, ...layout.shrubs], [layout]);
  const floor = useMemo(() => {
    const g = groundSurfaceGeometry(
      data,
      [
        {
          polygon: layout.boundary,
          color: "#727b4e",
          pitch: [1000, 1000],
          gap: 0,
        },
      ],
      0.002,
    );
    const p = g.getAttribute("position"),
      c = g.getAttribute("color");
    for (let i = 0; i < p.count; i++) {
      const factor =
        0.88 + groundNoise(p.getX(i) * 0.7, p.getZ(i) * 0.7) * 0.23;
      c.setXYZ(i, c.getX(i) * factor, c.getY(i) * factor, c.getZ(i) * factor);
    }
    return g;
  }, [data, layout]);
  useEffect(() => () => floor.dispose(), [floor]);
  return (
    <group name="Hundewiese: dense trees, shrubs and deterministic wildflower drifts">
      <mesh geometry={floor} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={1}
          polygonOffset
          polygonOffsetFactor={0}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <FoliagePlants
        plants={plants}
        name="Hundewiese layered woodland with shader-aware wind leaves"
      />
      <MeadowFlowers flowers={layout.flowers} />
    </group>
  );
};
