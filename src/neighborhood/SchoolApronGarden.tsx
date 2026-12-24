import { useEffect, useMemo } from "react";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import {
  APRON_SHRUB_BED as B,
  APRON_SHRUB_POLYGON,
  apronBedEastEdge,
  TALL_APRON_SHRUBS,
} from "./apronGardenLayout";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { FoliagePlants, type FoliagePlant } from "./SchoolFoliage";

export const SchoolApronGarden = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => {
    const soil = groundSurfaceGeometry(
      data,
      [
        {
          polygon: APRON_SHRUB_POLYGON,
          color: "#625e40",
          pitch: [0.3, 0.3],
          gap: 0,
        },
      ],
      0.004,
    );
    const plants: FoliagePlant[] = [];
    for (let x = B.minX + 0.32; x < B.maxX - 0.2; x += 0.57)
      for (let z = B.minZ + 0.32; z < B.maxZ - 0.2; z += 0.57) {
        if (
          Math.hypot(x - B.tree[0], z - B.tree[1]) < 0.45 ||
          x > apronBedEastEdge(z) - 0.26
        )
          continue;
        const px = x + (groundNoise(x, z) - 0.5) * 0.15,
          pz = z + (groundNoise(z, x) - 0.5) * 0.15,
          h = 0.48 + groundNoise(x + 5, z) * 0.28;
        plants.push({
          id: "apron-low-" + plants.length,
          position: [px, terrainSurfaceHeight(data, px, pz), pz],
          height: h,
          crownRadius: 0.42,
          shrub: true,
        });
      }
    TALL_APRON_SHRUBS.forEach((s, i) =>
      plants.push({
        id: "apron-tall-" + i,
        position: [
          s.center[0],
          terrainSurfaceHeight(data, s.center[0], s.center[1]),
          s.center[1],
        ],
        height: s.height,
        crownRadius: s.radius,
        shrub: true,
      }),
    );
    plants.push({
      id: "apron-tree",
      position: [B.tree[0], terrainSurfaceHeight(data, ...B.tree), B.tree[1]],
      height: B.treeHeight,
      crownRadius: 2.1,
    });
    return { soil, plants };
  }, [data]);
  useEffect(() => () => model.soil.dispose(), [model]);
  return (
    <group name="Southern apron shrub bed and central tree">
      <mesh geometry={model.soil} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <FoliagePlants
        plants={model.plants}
        name="Apron tree and layered shrubs"
      />
    </group>
  );
};
