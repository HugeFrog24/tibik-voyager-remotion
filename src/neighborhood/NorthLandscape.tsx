import { createLawnTexture } from "./lawnTexture";
import { useMemo, useEffect } from "react";
import type { NeighborhoodData } from "./neighborhoodData";
import { groundSurfaceGeometry, groundNoise } from "./groundSurfaceGeometry";
import { northLandscapeLayout } from "./northLandscapeLayout";
import { FoliagePlants } from "./SchoolFoliage";
import { ManholeCover } from "./SchoolNorthFacade";
import { campusCoverLayout } from "./campusCoverLayout";
import { northBackgroundLayout } from "./northBackgroundLayout";

/** One scene layer: source-terrain lawns, registered canopy centres and new understorey. */
export const NorthLandscape = ({
  data,
  showTrees,
}: {
  data: NeighborhoodData;
  showTrees: boolean;
}) => {
  const layout = useMemo(() => northLandscapeLayout(data), [data]);
  const covers = useMemo(() => campusCoverLayout(data), [data]);
  const turf = useMemo(createLawnTexture, []);
  useEffect(() => () => turf.dispose(), [turf]);
  const floor = useMemo(() => {
    const g = groundSurfaceGeometry(
      data,
      layout.lawns.map((p) => ({
        polygon: p.polygon,
        color: p.scope === "campus" ? "#7b8559" : "#788056",
        pitch: [1000, 1000],
        gap: 0,
      })),
      0.0025,
    );
    const p = g.getAttribute("position"),
      c = g.getAttribute("color");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        tone = 0.98 + groundNoise(x * 0.41, z * 0.41) * 0.04;
      c.setXYZ(i, c.getX(i) * tone, c.getY(i) * tone, c.getZ(i) * tone);
    }
    return g;
  }, [data, layout]);
  const plants = useMemo(() => [...layout.trees, ...layout.shrubs], [layout]);
  const paths = useMemo(() => groundSurfaceGeometry(data,
    northBackgroundLayout(data).surfaces.map((p) => ({
      polygon: p.polygon,
      color: p.kind === "paved" ? "#9c9b8c" : "#97886a",
      pitch: p.kind === "paved" ? [0.4, 0.4] as const : [1000, 1000] as const,
      gap: p.kind === "paved" ? 0.006 : 0,
      gridYaw: -0.046,
    })), 0.003), [data]);
  useEffect(() => () => paths.dispose(), [paths]);
  useEffect(() => () => floor.dispose(), [floor]);
  return (
    <group name="Zerbster green belts, campus lawn infill and satellite cover additions">
      <mesh geometry={floor} receiveShadow>
        <meshStandardMaterial
          map={turf}
          vertexColors
          roughness={1}
          polygonOffset
          polygonOffsetFactor={0}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh geometry={paths} receiveShadow name="Northern formal footpaths and diagonal worn-soil shortcut">
        <meshStandardMaterial vertexColors roughness={1} polygonOffset
          polygonOffsetFactor={0} polygonOffsetUnits={-2} />
      </mesh>
      {showTrees ? (
        <FoliagePlants
          maxLod={1}
          plants={plants}
          name="Zerbster registered canopies and dense wind-responsive understorey"
        />
      ) : null}
      {covers.map((p) => (
        <group key={p.id} name={p.id}>
          <ManholeCover cover={p} lidColor="#66685e" />
        </group>
      ))}
    </group>
  );
};
