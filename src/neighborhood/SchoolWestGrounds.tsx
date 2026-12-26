import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  Object3D,
  Quaternion,
  RepeatWrapping,
  RGBAFormat,
  Vector3,
} from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "./neighborhoodData";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { schoolSandPatches } from "./schoolSandLayout";
import { schoolSandGeometry } from "./schoolSandGeometry";
import {SchoolWestGarden} from "./SchoolWestGarden";
import { SchoolPlayground } from "./SchoolPlayground";
import { WestLandscape } from "./WestLandscape";
import { FordTransit } from "./FordTransit";
import { NestSwing } from "./NestSwing";
import { WestYardFixtures } from "./WestYardFixtures";
import { applyAulaCellarCut } from "./aulaCellarLayout";
import { applyTransitGlassShadow } from "./transitGlassShadow";
import {
  WEST_GROUNDS_MATERIALS,
  WEST_SAND_AREAS,
  WEST_SHADE_SAIL,
  westPavingZones,
} from "./schoolWestGroundsLayout";

const grainTexture = (wood = false) => {
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const noise = groundNoise(x, y),
        grain = wood
          ? 0.5 +
            0.3 * Math.sin(x * 0.65 + Math.sin(y * 0.06) * 2) +
            0.2 * noise
          : noise;
      const value = Math.round(85 + grain * 110);
      pixels.set([value, value, value, 255], (y * 128 + x) * 4);
    }
  const texture = new DataTexture(pixels, 128, 128, RGBAFormat);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
};

const TimberEdges = ({
  data,
  bump,
}: {
  data: NeighborhoodData;
  bump: DataTexture;
}) => {
  const ref = useRef<InstancedMesh>(null);
  const boards = useMemo(
    () =>
      WEST_SAND_AREAS.flatMap((area) =>
        area.polygon.flatMap(([x, z], edge) => {
          const [ex, ez] = area.polygon[(edge + 1) % area.polygon.length],
            length = Math.hypot(ex - x, ez - z),
            count = Math.ceil(length / 0.8);
          return Array.from({ length: count }, (_, i) => {
            const a = new Vector3(
                x + ((ex - x) * i) / count,
                0,
                z + ((ez - z) * i) / count,
              ),
              b = new Vector3(
                x + ((ex - x) * (i + 1)) / count,
                0,
                z + ((ez - z) * (i + 1)) / count,
              );
            a.y = terrainSurfaceHeight(data, a.x, a.z) + 0.09;
            b.y = terrainSurfaceHeight(data, b.x, b.z) + 0.09;
            return { a, b };
          });
        }),
      ),
    [data],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const object = new Object3D(),
      up = new Vector3(0, 1, 0);
    boards.forEach(({ a, b }, i) => {
      const delta = b.clone().sub(a);
      object.position.copy(a).add(b).multiplyScalar(0.5);
      object.quaternion.setFromUnitVectors(up, delta.clone().normalize());
      object.scale.set(0.18, delta.length() + 0.006, 0.18);
      object.updateMatrix();
      mesh.setMatrixAt(i, object.matrix);
      mesh.setColorAt(
        i,
        new Color(WEST_GROUNDS_MATERIALS.timber).multiplyScalar(
          0.9 + groundNoise(i, 4) * 0.2,
        ),
      );
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [boards]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, boards.length]}
      castShadow
      receiveShadow
      name="Weathered timber sandbox edging"
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        color="white"
        roughness={0.92}
        bumpMap={bump}
        bumpScale={0.003}
      />
    </instancedMesh>
  );
};

const ShadeSail = ({ data }: { data: NeighborhoodData }) => {
  const model = useMemo(() => {
    const anchors = WEST_SHADE_SAIL.anchors.map(
      ([x, h, z]) => new Vector3(x, terrainSurfaceHeight(data, x, z) + h, z),
    );
    const positions: number[] = [],
      uv: number[] = [],
      indices: number[] = [],
      nx = 24,
      nz = 18;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          v = j / nz,
          a = u + 0.06 * Math.sin(v * Math.PI) * (1 - 2 * u),
          b = v + 0.08 * Math.sin(u * Math.PI) * (1 - 2 * v);
        const p = anchors[0]
          .clone()
          .multiplyScalar((1 - a) * (1 - b))
          .addScaledVector(anchors[1], a * (1 - b))
          .addScaledVector(anchors[2], a * b)
          .addScaledVector(anchors[3], (1 - a) * b);
        p.y -= 0.62 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
        positions.push(...p.toArray());
        uv.push(u, v);
        if (i < nx && j < nz) {
          const k = j * (nx + 1) + i;
          indices.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
        }
      }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return { anchors, geometry };
  }, [data]);
  useEffect(() => () => model.geometry.dispose(), [model]);
  return (
    <group name="Mint green tensioned shade sail over the southern sand area">
      <mesh geometry={model.geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={WEST_GROUNDS_MATERIALS.sail}
          roughness={0.94}
          side={DoubleSide}
        />
      </mesh>
      {model.anchors.map((top, i) => {
        const base = new Vector3(
            top.x,
            terrainSurfaceHeight(data, top.x, top.z) - 0.12,
            top.z,
          ),
          delta = top.clone().sub(base);
        const quaternion = new Quaternion().setFromUnitVectors(
          new Vector3(0, 1, 0),
          delta.clone().normalize(),
        );
        return (
          <mesh
            key={i}
            position={base.clone().add(top).multiplyScalar(0.5)}
            quaternion={quaternion}
            castShadow
          >
            <cylinderGeometry args={[0.065, 0.07, delta.length() + 0.16, 12]} />
            <meshStandardMaterial
              color="#68624f"
              roughness={0.82}
              metalness={0.16}
            />
          </mesh>
        );
      })}
    </group>
  );
};

export const SchoolWestGrounds = ({ data, swingSeconds }: { data: NeighborhoodData; swingSeconds?: number }) => {
  const surfaces = useMemo(() => {
    const zones = westPavingZones();
    const paving = (material: "slab" | "sett" | "brick") =>
      groundSurfaceGeometry(
        data,
        zones
          .filter((z) => z.material === material && z.role !== "junction")
          .map((zone) => ({
            polygon: zone.polygon,
            color: zone.color ?? WEST_GROUNDS_MATERIALS[material].color,
            pitch: zone.pitch ?? WEST_GROUNDS_MATERIALS[material].pitch,
            gap: zone.gap ?? WEST_GROUNDS_MATERIALS[material].gap,
            stagger: material !== "slab" && !zone.bond,
            bond: zone.bond,
            gridYaw: zone.gridYaw,
            gridOrigin: zone.gridOrigin,
          })),
        0.003,
      );
    return {
      slab: paving("slab"),
      sett: paving("sett"),
      brick: paving("brick"),
      junctions:groundSurfaceGeometry(data,zones.filter(z=>z.role==="junction").map(z=>({polygon:z.polygon,color:z.color!,pitch:z.pitch!,gap:.006})),.0045),
      bed: groundSurfaceGeometry(
        data,
        zones.map((z) => ({
          polygon: z.polygon,
          color: "#62675d",
          pitch: [2, 2],
          gap: 0,
        })),
        0.0007,
      ),
      sand: schoolSandGeometry(data,schoolSandPatches().slice(0,2)),
    };
  }, [data]);
  const grain = useMemo(() => grainTexture(), []),
    wood = useMemo(() => grainTexture(true), []);
  useEffect(
    () => () => Object.values(surfaces).forEach((g) => g.dispose()),
    [surfaces],
  );
  useEffect(
    () => () => {
      grain.dispose();
      wood.dispose();
    },
    [grain, wood],
  );
  return (
    <group name="Registered west forecourt paving and two sand areas">
      <WestLandscape data={data} />
      <mesh geometry={surfaces.junctions} receiveShadow name="White plus-shaped schoolyard junctions"><meshStandardMaterial vertexColors roughness={.96} customProgramCacheKey={()=>"transit-glass-paving-v1"} onBeforeCompile={shader=>applyTransitGlassShadow(shader,data)}/></mesh>
      <mesh geometry={surfaces.bed} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} customProgramCacheKey={()=>"aula-cellar-paving-bed-transit-v2"} onBeforeCompile={shader=>{applyAulaCellarCut(shader,data);applyTransitGlassShadow(shader,data);}}/>
      </mesh>
      {(["slab", "sett", "brick"] as const).map((material) => (
        <mesh key={material} geometry={surfaces[material]} receiveShadow>
          <meshStandardMaterial
            vertexColors
            roughness={WEST_GROUNDS_MATERIALS[material].roughness}
            metalness={0}
            bumpMap={grain}
            bumpScale={material === "slab" ? 0.0015 : 0.003}
            customProgramCacheKey={()=>"aula-cellar-paving-transit-v2"}
            onBeforeCompile={shader=>{applyAulaCellarCut(shader,data);applyTransitGlassShadow(shader,data);}}
          />
        </mesh>
      ))}
      <mesh
        geometry={surfaces.sand}
        receiveShadow
        name="Irregular loose sand mounds and hollows — registered west play areas"
        castShadow
      >
        <meshStandardMaterial
          vertexColors
          roughness={1}
          metalness={0}
          bumpMap={grain}
          bumpScale={0.007}
        />
      </mesh>
      <TimberEdges data={data} bump={wood} />
      <ShadeSail data={data} />
      <SchoolWestGarden data={data} />
      <SchoolPlayground data={data} wood={wood} />
      <FordTransit data={data} />
      <WestYardFixtures data={data} />
      <NestSwing data={data} wood={wood} grain={grain} riderSeconds={swingSeconds} />
    </group>
  );
};
