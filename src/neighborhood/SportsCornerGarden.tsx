import { useEffect, useMemo } from "react";
import { DataTexture, NoColorSpace, RepeatWrapping, RGBAFormat } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { sportsCornerGardenLayout } from "./sportsCornerGardenLayout";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { PlayBoxes } from "./SchoolPlayground";
import { FoliagePlants } from "./SchoolFoliage";

export const SportsCornerGarden = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => sportsCornerGardenLayout(data), [data]);
  const soil = useMemo(
    () =>
      groundSurfaceGeometry(
        data,
        [{ polygon: model.soil, color: "#55523b", pitch: [0.3, 0.3], gap: 0 }],
        0.003,
      ),
    [data, model],
  );
  const grain = useMemo(() => {
    const pixels = new Uint8Array(64 * 64 * 4);
    for (let z = 0; z < 64; z++)
      for (let x = 0; x < 64; x++) {
        const n = Math.floor(
          110 +
            Math.sin(x * 0.7 + Math.sin(z * 0.09) * 0.8) * 27 +
            groundNoise(x, Math.floor(z / 6)) * 30,
        );
        pixels.set([n, n, n, 255], (z * 64 + x) * 4);
      }
    const t = new DataTexture(pixels, 64, 64, RGBAFormat);
    t.colorSpace = NoColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(() => () => soil.dispose(), [soil]);
  useEffect(() => () => grain.dispose(), [grain]);
  const boxes = model.benches.flatMap((b) => b.boxes);
  return (
    <group name="North Turnhalle sports corner benches and dense shrub bed">
      <mesh geometry={soil} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <PlayBoxes
        boxes={boxes.filter((b) => b.material === "wood")}
        wood={grain}
      />
      <PlayBoxes boxes={boxes.filter((b) => b.material !== "wood")} />
      <FoliagePlants
        plants={model.bushes}
        name="Dense sports corner shrubs with shared wind and shadows"
      />
    </group>
  );
};
