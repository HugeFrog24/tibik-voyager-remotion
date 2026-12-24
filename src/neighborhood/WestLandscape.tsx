import { populateInstances } from "./sceneGeometry";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  LinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { westLandscapeLayout } from "./westLandscapeLayout";
import { FoliagePlants } from "./SchoolFoliage";
import { applyAulaCellarCut } from "./aulaCellarLayout";

type Instance = {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  rotation?: number;
};
const Instances = ({
  items,
  shape,
  name,
}: {
  items: Instance[];
  shape: "crown" | "blade" | "trunk";
  name: string;
}) => {
  const ref = useRef<InstancedMesh>(null);
  const blade = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute(
        [
          -0.48, 0, 0, 0.48, 0, 0, 0.1, 1, 0.15, 0, 0, -0.48, 0, 0, 0.48, -0.15,
          0.85, 0.1, -0.34, 0, -0.34, 0.34, 0, 0.34, -0.1, 0.92, 0.06,
        ],
        3,
      ),
    );
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => blade.dispose(), [blade]);
  useLayoutEffect(() => {
    populateInstances(ref.current, items, (o, v, i) => {
      o.position.set(...v.position);
      o.scale.set(...v.scale);
      o.rotation.set(0, v.rotation ?? i * 2.39, 0);
      return new Color(v.color);
    });
  }, [items]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      name={name}
      castShadow={shape !== "blade"}
      receiveShadow
    >
      {shape === "crown" ? (
        <icosahedronGeometry args={[1, 2]} />
      ) : shape === "trunk" ? (
        <cylinderGeometry args={[0.68, 1, 1, 9]} />
      ) : (
        <primitive object={blade} attach="geometry" />
      )}
      <meshStandardMaterial
        color="white"
        roughness={1}
        side={shape === "blade" ? DoubleSide : undefined}
      />
    </instancedMesh>
  );
};

export const WestLandscape = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => {
    const layout = westLandscapeLayout(data),
      blades: Instance[] = [];
    for (let x = -70; x < -17; x += 0.45)
      for (let z = -34; z < 45; z += 0.45) {
        const px = x + (groundNoise(x, z) - 0.5) * 0.4,
          pz = z + (groundNoise(z, x) - 0.5) * 0.4;
        if (!layout.isGrass(px, pz)) continue;
        const n = groundNoise(px, pz);
        blades.push({
          position: [px, terrainSurfaceHeight(data, px, pz) + 0.007, pz],
          scale: [0.11 + n * 0.08, 0.065 + n * 0.075, 0.11 + n * 0.08],
          color: ["#6e804e", "#778653", "#5e7647", "#7b8955"][
            Math.floor(n * 4)
          ],
        });
      }
    const grass = groundSurfaceGeometry(
      data,
      layout.grass.map((polygon) => ({
        polygon,
        color: "#718051",
        pitch: [1.2, 1.2],
        gap: 0,
      })),
      0.0045,
    );
    return { grass, blades, trees: layout.trees };
  }, [data]);
  const turf = useMemo(() => {
    const pixels = new Uint8Array(256 * 256 * 4);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const n = groundNoise(x, y),
          low = groundNoise(Math.floor(x / 24), Math.floor(y / 24));
        const value = 150 + n * 55 + low * 35;
        pixels.set([value, value, value * 0.95, 255], (y * 256 + x) * 4);
      }
    const t = new DataTexture(pixels, 256, 256, RGBAFormat);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(0.035, 0.035);
    t.minFilter = t.magFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(
    () => () => {
      model.grass.dispose();
    },
    [model],
  );
  useEffect(() => () => turf.dispose(), [turf]);
  return (
    <group name="DOP20 registered west lawns and DOM-height deciduous trees">
      <mesh geometry={model.grass} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={turf}
          roughness={1}
          customProgramCacheKey={() => "aula-cellar-grass-v1"}
          onBeforeCompile={(shader) => applyAulaCellarCut(shader, data)}
        />
      </mesh>
      <Instances
        items={model.blades}
        shape="blade"
        name="Short varied grass tufts, excluded from paving and sand"
      />
      <FoliagePlants
        plants={useMemo(
          () =>
            model.trees.map((t) => ({
              ...t,
              id: `west-${t.id}`,
              position: [
                t.position[0],
                terrainSurfaceHeight(data, t.position[0], t.position[2]),
                t.position[2],
              ] as [number, number, number],
            })),
          [model.trees, data],
        )}
        name="Aerial-registered west trees with DOM heights"
      />
    </group>
  );
};
