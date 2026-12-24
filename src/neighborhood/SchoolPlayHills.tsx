import { useEffect, useMemo } from "react";
import { DataTexture, DoubleSide, RepeatWrapping, RGBAFormat } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import { playHillsGeometry } from "./playHillsLayout";
import { groundNoise } from "./groundSurfaceGeometry";

export const SchoolPlayHills = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => playHillsGeometry(data), [data]);
  const bump = useMemo(() => {
    const pixels = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < 64 * 64; i++) {
      const n = 110 + groundNoise(i % 64, Math.floor(i / 64)) * 100;
      pixels.set([n, n, n, 255], i * 4);
    }
    const t = new DataTexture(pixels, 64, 64, RGBAFormat);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(
    () => () => {
      model.geometry.dispose();
      model.pipeOuter.dispose();
      model.pipeInner.dispose();
      model.pipeMouths.dispose();
    },
    [model],
  );
  useEffect(() => () => bump.dispose(), [bump]);
  return (
    <group name="Three grassy play hills with open red crawl tunnel">
      <mesh geometry={model.geometry} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={1}
          bumpMap={bump}
          bumpScale={0.012}
        />
      </mesh>
      <mesh geometry={model.pipeOuter} castShadow receiveShadow>
        <meshStandardMaterial
          color="#ba3b31"
          roughness={0.78}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={model.pipeInner} receiveShadow>
        <meshStandardMaterial
          color="#a7382d"
          roughness={0.88}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={model.pipeMouths} receiveShadow>
        <meshStandardMaterial
          color="#cc4938"
          roughness={0.76}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
};
