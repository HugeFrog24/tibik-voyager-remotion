import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useThree } from "@react-three/fiber";
import {
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshDepthMaterial,
  MeshDistanceMaterial,
  MeshStandardMaterial,
  Object3D,
  RGBADepthPacking,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from "three";
import {
  decodeFoliageGeometry,
  foliageDetailLevel,
  foliageSeed,
  type FoliageManifest,
} from "./foliageGeometry.ts";
import { applyFoliageWind, type WindUniforms } from "./foliageWind.ts";
import type { NeighborhoodData } from "./neighborhoodData.ts";
import { checkedPlanting } from "./treePlanting.ts";

const PlantingData = createContext<NeighborhoodData | null>(null);

export type FoliagePlant = {
  id: string;
  position: readonly [number, number, number];
  height: number;
  crownRadius: number;
  shrub?: boolean;
  color?: string;
  windScale?: number;
};
const path = "neighborhood/halle-oebisfelder/foliage/";
const loadResources = async () => {
  const loader = new TextureLoader();
  const [manifest, binary, ...textures] = await Promise.all([
    fetch(staticFile(path + "trees.json")).then((r) => {
      if (!r.ok) throw Error("Foliage manifest unavailable");
      return r.json() as Promise<FoliageManifest>;
    }),
    fetch(staticFile(path + "trees.bin")).then((r) => {
      if (!r.ok) throw Error("Foliage geometry unavailable");
      return r.arrayBuffer();
    }),
    ...["bark.png", "leaf-0.png", "leaf-1.png", "leaf-2.png"].map((name) =>
      loader.loadAsync(staticFile(path + name)),
    ),
  ]);
  textures.forEach((t) => {
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
  });
  const variants = decodeFoliageGeometry(manifest, binary);
  const uniforms: WindUniforms = {
    uFoliageTime: { value: 0 },
    uFoliageStrength: { value: 0.65 },
    uFoliageSun: { value: new Vector3(-0.3796, 0.84365, 0.3796) },
    uFoliageSunPower: { value: 2.2 },
  };
  const materials = variants.map((_, i) => {
    const bark = new MeshStandardMaterial({
      map: textures[0],
      color: "#8a806d",
      roughness: 0.96,
    });
    const leaf = new MeshStandardMaterial({
      map: textures[1 + (i % 3)],
      color: "white",
      side: DoubleSide,
      alphaTest: 0.45,
      roughness: 0.88,
    });
    const barkDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    const barkDistance = new MeshDistanceMaterial();
    const leafDepth = new MeshDepthMaterial({
      depthPacking: RGBADepthPacking,
      map: leaf.map,
      alphaTest: leaf.alphaTest,
      side: DoubleSide,
    });
    const leafDistance = new MeshDistanceMaterial({
      map: leaf.map,
      alphaTest: leaf.alphaTest,
      side: DoubleSide,
    });
    for (const m of [bark, barkDepth, barkDistance])
      applyFoliageWind(m, uniforms, false, m === bark);
    for (const m of [leaf, leafDepth, leafDistance])
      applyFoliageWind(m, uniforms, true, m === leaf);
    return { bark, leaf, barkDepth, barkDistance, leafDepth, leafDistance };
  });
  return {
    variants,
    materials,
    uniforms,
    dispose() {
      variants.forEach((v) =>
        [...v.bark, ...v.leaves].forEach((g) => g.dispose()),
      );
      materials.forEach((m) => Object.values(m).forEach((v) => v.dispose()));
      textures.forEach((t) => t.dispose());
    },
  };
};
type Resources = Awaited<ReturnType<typeof loadResources>>;
const Context = createContext<Resources | null>(null);
/** Additional instanced meadow plants share the same frame/solar uniforms and
 * surface/depth/distance deformation as the pinned tree foliage. */
export const useFoliageWindUniforms = () => {
  const resources = useContext(Context);
  if (!resources)
    throw new Error("Wind-driven plants need SchoolFoliageProvider");
  return resources.uniforms;
};
type WindClockProps = {
  sunDirection?: readonly number[];
  sunPower?: number;
  timeOffset?: number;
  timeScale?: number;
};
const WindClock = ({
  sunDirection,
  sunPower = 2.2,
  timeOffset = 0,
  timeScale = 1,
}: WindClockProps) => {
  const resources = useContext(Context),
    frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  useLayoutEffect(() => {
    if (!resources) return;
    resources.uniforms.uFoliageTime.value =
      timeOffset + (frame / fps) * timeScale;
    resources.uniforms.uFoliageSun.value.set(
      sunDirection?.[0] ?? -0.3796,
      sunDirection?.[1] ?? 0.84365,
      sunDirection?.[2] ?? 0.3796,
    );
    resources.uniforms.uFoliageSunPower.value = sunPower;
  }, [resources, frame, fps, timeOffset, timeScale, sunDirection, sunPower]);
  return null;
};

/** Assets and instances are code-generated from the source placement data. */
export const SchoolFoliageProvider = ({
  data,
  children,
  sunDirection,
  sunPower = 2.2,
  timeOffset = 0,
  timeScale = 1,
}: {
  data: NeighborhoodData;
  children: ReactNode;
  sunDirection?: readonly number[];
  sunPower?: number;
  timeOffset?: number;
  timeScale?: number;
}) => {
  const [resources, setResources] = useState<Resources | null>(null);
  const [handle] = useState(() =>
    delayRender("Loading pinned EZ-Tree geometry and project leaf maps"),
  );
  useEffect(() => {
    let active = true,
      loaded: Resources | undefined;
    loadResources()
      .then((r) => {
        loaded = r;
        if (active) setResources(r);
        else r.dispose();
      })
      .catch((error) => {
        if (active) cancelRender(error);
      });
    return () => {
      active = false;
      loaded?.dispose();
      continueRender(handle);
    };
  }, [handle]);
  useEffect(() => {
    if (resources) continueRender(handle);
  }, [resources, handle]);
  return resources ? (
    <PlantingData.Provider value={data}>
      <Context.Provider value={resources}>
        <WindClock
          sunDirection={sunDirection}
          sunPower={sunPower}
          timeOffset={timeOffset}
          timeScale={timeScale}
        />
        {children}
      </Context.Provider>
    </PlantingData.Provider>
  ) : null;
};

export const FoliagePlants = ({
  plants: candidates,
  name,
  maxLod = 2,
}: {
  plants: FoliagePlant[];
  name: string;
  /** Optional inspection cap: retain enough leaf cards in distant canopy surveys. */
  maxLod?: 0 | 1 | 2;
}) => {
  const resources = useContext(Context),
    data = useContext(PlantingData),
    { camera } = useThree(),
    frame = useCurrentFrame();
  const plants = useMemo(() => {
    if (!data)
      throw Error("FoliagePlants requires a planting surface catalogue");
    return checkedPlanting(data, candidates);
  }, [data, candidates]);
  const batches = useMemo(() => {
    if (!resources) return null;
    const group = new Group();
    group.name = name;
    const entries = resources.variants.flatMap((variant, v) =>
      variant.leaves.map((leaves, level) => {
        const source = variant.bark[level],
          m = resources.materials[v];
        const make = (original: BufferGeometry, leaf: boolean) => {
          const g = new BufferGeometry();
          for (const [key, a] of Object.entries(original.attributes))
            g.setAttribute(key, a);
          g.setIndex(original.index);
          g.setAttribute(
            "plantWind",
            new InstancedBufferAttribute(
              new Float32Array(Math.max(1, plants.length) * 4),
              4,
            ),
          );
          g.setAttribute(
            "plantWindScale",
            new InstancedBufferAttribute(
              new Float32Array(Math.max(1, plants.length)),
              1,
            ),
          );
          const mesh = new InstancedMesh(
            g,
            leaf ? m.leaf : m.bark,
            Math.max(1, plants.length),
          );
          mesh.count = 0;
          mesh.castShadow = mesh.receiveShadow = true;
          mesh.customDepthMaterial = leaf ? m.leafDepth : m.barkDepth;
          mesh.customDistanceMaterial = leaf ? m.leafDistance : m.barkDistance;
          mesh.name = `${name}: variant ${v}, detail ${level}, ${leaf ? "leaf cards" : "branches"}`;
          group.add(mesh);
          return mesh;
        };
        return {
          variant: v,
          level,
          leaves: make(leaves, true),
          bark: make(source, false),
        };
      }),
    );
    return { group, entries };
  }, [resources, plants, name]);
  useEffect(
    () => () => {
      batches?.entries.forEach((b) =>
        [b.leaves, b.bark].forEach((m) => {
          m.geometry.dispose();
          m.dispose();
        }),
      );
    },
    [batches],
  );
  useLayoutEffect(() => {
    if (!batches) return;
    batches.entries.forEach((b) => {
      b.leaves.count = b.bark.count = 0;
    });
    const o = new Object3D(),
      color = new Color();
    for (const p of plants) {
      const seed = foliageSeed(p.id),
        variant = seed % 4;
      const distance = camera.position.distanceTo(new Vector3(...p.position));
      const level = Math.min(
        maxLod,
        p.shrub
          ? Math.min(2, foliageDetailLevel(distance, p.height) + 1)
          : foliageDetailLevel(distance, p.height),
      );
      const b = batches.entries[variant * 3 + level],
        yaw = (seed % 6283) / 1000;
      o.position.set(...p.position);
      o.rotation.set(0, yaw, 0);
      o.scale.set(p.crownRadius, p.height, p.crownRadius);
      o.updateMatrix();
      // Convert one world-space wind direction into the instance's local axes.
      const amplitude =
        Math.min(0.3, p.height * 0.014) / Math.max(0.15, p.crownRadius);
      const wx = (Math.cos(yaw) * 0.9 - Math.sin(yaw) * 0.435) * amplitude;
      const wz = (Math.sin(yaw) * 0.9 + Math.cos(yaw) * 0.435) * amplitude;
      for (const mesh of p.shrub ? [b.leaves] : [b.leaves, b.bark]) {
        const i = mesh.count++;
        mesh.setMatrixAt(i, o.matrix);
        (
          mesh.geometry.attributes.plantWind as InstancedBufferAttribute
        ).setXYZW(i, wx, wz, (seed % 10000) / 1000, p.shrub ? 1 : 0);
        (
          mesh.geometry.attributes.plantWindScale as InstancedBufferAttribute
        ).setX(i, Math.max(0, p.windScale ?? 1));
        color.set(
          mesh === b.bark
            ? "white"
            : (p.color ?? ["#7b9258", "#71864f", "#83975e"][seed % 3]),
        );
        mesh.setColorAt(i, color);
      }
    }
    for (const b of batches.entries)
      for (const m of [b.leaves, b.bark]) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.geometry.attributes.plantWind.needsUpdate = true;
        m.geometry.attributes.plantWindScale.needsUpdate = true;
        m.computeBoundingSphere();
        if (m.boundingSphere) m.boundingSphere.radius += 0.35;
      }
  }, [batches, plants, camera, frame, maxLod]);
  return batches ? <primitive object={batches.group} /> : null;
};
