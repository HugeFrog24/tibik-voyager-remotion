import { useEffect, useMemo } from "react";
import {
  DataTexture,
  DoubleSide,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
} from "three";
import { groundNoise } from "./groundSurfaceGeometry";
import { easternStreetGeometries } from "./easternStreetGeometry";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import { easternStreetPlan } from "./zscherbenerEastStreetLayout";

/** Metric, source-registered generated layer. Cameras have independent literal
 * Studio presets; these road/paving meshes intentionally share one code template. */
export const ZscherbenerEastStreet = ({ data }: { data: NeighborhoodData }) => {
  const plan = useMemo(() => easternStreetPlan(data), [data]);
  const g = useMemo(() => {
    const surfaces = easternStreetGeometries(data, plan);
    const grain = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < 64 * 64; i++) {
      const v = 75 + Math.round(groundNoise(i % 64, Math.floor(i / 64)) * 110);
      grain.set([v, v, v, 255], i * 4);
    }
    const texture = new DataTexture(grain, 64, 64, RGBAFormat);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.colorSpace = NoColorSpace;
    texture.needsUpdate = true;
    return { ...surfaces, texture };
  }, [data, plan]);
  useEffect(
    () => () => Object.values(g).forEach((resource) => resource.dispose()),
    [g],
  );
  return (
    <group name="Zscherbener street continuation — zebra to eastern school perimeter">
      <mesh geometry={g.roads} receiveShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={g.texture}
          bumpScale={0.006}
          roughness={0.97}
          polygonOffset
          polygonOffsetFactor={0}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh geometry={g.walks} receiveShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={g.texture}
          bumpScale={0.004}
          roughness={0.95}
        />
      </mesh>
      <mesh geometry={g.repairs} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.96}
          polygonOffset
          polygonOffsetFactor={0}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh geometry={g.kerbs} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.9}
          polygonOffset
          polygonOffsetFactor={0}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh geometry={g.kerbFaces} receiveShadow>
        <meshStandardMaterial
          color="#898c80"
          roughness={0.92}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={g.paint} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.93} />
      </mesh>
      {plan.covers.map((cover, i) => {
        const [x, z] = cover.center,
          y = terrainSurfaceHeight(data, x, z) + 0.006;
        return (
          <group
            key={i}
            position={[x, y, z]}
            name="Interpreted cast-iron road cover"
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[cover.radius, 32]} />
              <meshStandardMaterial
                color="#585a52"
                roughness={0.88}
                metalness={0.35}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
              <ringGeometry args={[cover.radius - 0.032, cover.radius, 32]} />
              <meshStandardMaterial
                color="#3d433c"
                roughness={0.8}
                metalness={0.45}
              />
            </mesh>
            {[-0.14, 0, 0.14].map((d) => (
              <mesh key={d} position={[d, 0.0015, 0]}>
                <boxGeometry args={[0.012, 0.002, 0.39]} />
                <meshStandardMaterial color="#343a33" roughness={0.86} />
              </mesh>
            ))}
          </group>
        );
      })}
      {plan.drains.map((drain, i) => {
        const [x, z] = drain.center,
          y = terrainSurfaceHeight(data, x, z) + 0.006;
        return (
          <group
            key={i}
            position={[x, y, z]}
            rotation={[0, -drain.yaw, 0]}
            name="Interpreted curbside drainage grate"
          >
            <mesh>
              <boxGeometry args={[0.5, 0.006, 0.29]} />
              <meshStandardMaterial
                color="#343d35"
                roughness={0.87}
                metalness={0.5}
              />
            </mesh>
            {Array.from({ length: 8 }, (_, n) => (
              <mesh key={n} position={[(n - 3.5) * 0.057, 0.006, 0]}>
                <boxGeometry args={[0.022, 0.008, 0.26]} />
                <meshStandardMaterial
                  color="#73776a"
                  roughness={0.79}
                  metalness={0.5}
                />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};
