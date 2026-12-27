import {
  BufferGeometry,
  DoubleSide,
  FrontSide,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Scene,
  Matrix3,
  Matrix4,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
  InstancedMesh,
  DirectionalLight,
  Color,
} from "three";
import { glassDirectTransmission } from "./glassTransmission.ts";

export type OpticalMaterialHook = {
  compile: MeshStandardMaterial["onBeforeCompile"];
  key: MeshStandardMaterial["customProgramCacheKey"];
  patchedCompile: MeshStandardMaterial["onBeforeCompile"];
  patchedKey: MeshStandardMaterial["customProgramCacheKey"];
};

/** Compose with current R3F props, including props replaced since the last frame.
 * Merely remembering a material UUID loses the patch after an inline prop update. */
export const reapplyOpticalReceiver = (
  material: MeshStandardMaterial,
  hooks: Map<MeshStandardMaterial, OpticalMaterialHook>,
  patch: (
    shader: Parameters<MeshStandardMaterial["onBeforeCompile"]>[0],
  ) => void,
) => {
  const previous = hooks.get(material);
  if (
    previous &&
    material.onBeforeCompile === previous.patchedCompile &&
    material.customProgramCacheKey === previous.patchedKey
  )
    return;
  const compile =
      material.onBeforeCompile === previous?.patchedCompile
        ? previous.compile
        : material.onBeforeCompile,
    key =
      material.customProgramCacheKey === previous?.patchedKey
        ? previous.key
        : material.customProgramCacheKey;
  material.onBeforeCompile = compile;
  material.customProgramCacheKey = key;
  const signature = key.call(material);
  const patchedCompile: MeshStandardMaterial["onBeforeCompile"] = function (
    shader,
    renderer,
  ) {
    compile.call(material, shader, renderer);
    patch(shader);
  };
  const patchedKey = () =>
    signature + ":architectural-optics-sixteen-array-layers-v3";
  hooks.set(material, { compile, key, patchedCompile, patchedKey });
  material.onBeforeCompile = patchedCompile;
  material.customProgramCacheKey = patchedKey;
  material.needsUpdate = true;
};

/** LightShadow.updateMatrices updates its pose/frustum but does not refresh
 * OrthographicCamera projection after nested R3F shadow-camera props change.
 * Prepare both before any custom pass, including the very first requested frame. */
export const prepareArchitecturalSun = (light: DirectionalLight) => {
  light.updateWorldMatrix(true, false);
  light.target.updateWorldMatrix(true, false);
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.updateMatrices(light);
};

const topologyCache = new WeakMap<
  BufferGeometry,
  { key: string; closed: boolean }
>();

/** Count each closed pane volume once. Open sheets must transmit from either
 * direction; closed volumes rasterize their light-facing entry surface only.
 * @internal Exported for topology regressions; runtime consumers are in this module. */
export const isClosedOpticalSurface = (geometry: BufferGeometry) => {
  const p = geometry.getAttribute("position"),
    edges = new Map<string, number>();
  if (!p) return false;
  const version = `${"version" in p ? p.version : p.data.version}/${p.count}/${geometry.index?.version}/${geometry.index?.count}`;
  const cached = topologyCache.get(geometry);
  if (cached?.key === version) return cached.closed;
  const count = geometry.index?.count ?? p.count;
  const key = (i: number) =>
    [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 1e6)).join(",");
  for (let i = 0; i < count; i += 3) {
    const indices = [0, 1, 2].map((j) =>
      geometry.index ? geometry.index.getX(i + j) : i + j,
    );
    for (let j = 0; j < 3; j++) {
      const a = key(indices[j]),
        b = key(indices[(j + 1) % 3]);
      if (a === b) continue;
      const k = [a, b].sort().join("|");
      edges.set(k, (edges.get(k) ?? 0) + 1);
    }
  }
  const closed = edges.size > 0 && [...edges.values()].every((n) => n === 2);
  topologyCache.set(geometry, { key: version, closed });
  return closed;
};
const opticalPath = (mesh: Mesh) => {
  const names: string[] = [];
  let object = mesh as import("three").Object3D | null;
  while (object) {
    if (object.name) names.unshift(object.name);
    object = object.parent;
  }
  return names.join(" / ");
};
const isArchitecturalGlass = (
  mesh: Mesh,
  material: Material,
): material is MeshPhysicalMaterial =>
  material instanceof MeshPhysicalMaterial &&
  material.transmission > 0 &&
  material.userData.opticalFamily !== "vehicle" &&
  !/parked vehicle|Ford Transit|red Transit|Voyager|frog|crow|Clawd|caped|bubble/i.test(
    opticalPath(mesh),
  );

export const architecturalTransmissionMeshes = (scene: Scene) => {
  const rows: {
    mesh: Mesh;
    material: MeshPhysicalMaterial;
    side: typeof FrontSide | typeof DoubleSide;
  }[] = [];
  scene.traverseVisible((object) => {
    if (!(object instanceof Mesh)) return;
    if (Array.isArray(object.material)) {
      if (object.material.some((m) => isArchitecturalGlass(object, m)))
        throw Error(
          `Architectural optics needs a split glass draw for multi-material mesh: ${opticalPath(object)}`,
        );
      return;
    }
    if (isArchitecturalGlass(object, object.material))
      rows.push({
        mesh: object,
        material: object.material,
        side: isClosedOpticalSurface(object.geometry) ? FrontSide : DoubleSide,
      });
  });
  return rows;
};

/** Existing opaque stationary casters, including unnamed fixtures. Do not turn
 * posters/effects into new casters or reclassify moving characters and foliage. */
export const architecturalOpaqueCasters = (scene: Scene) => {
  const rows: { mesh: Mesh; material: MeshStandardMaterial }[] = [];
  scene.traverseVisible((object) => {
    if (!(object instanceof Mesh) || !object.castShadow) return;
    const path = opticalPath(object);
    if (
      /parked vehicle|Transit|frog|Tibik|Clawd|caped?|cape student|character|mascot|plush|crow|foliage|\btree|grass|flower|cloud|fish|bubble/i.test(
        path,
      )
    )
      return;
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material]) {
      if (
        !(material instanceof MeshStandardMaterial) ||
        material.transparent ||
        material.opacity < 1 ||
        material.alphaTest > 0 ||
        (material instanceof MeshPhysicalMaterial && material.transmission > 0)
      )
        continue;
      rows.push({ mesh: object, material });
    }
  });
  return rows;
};

/** Independent CPU oracle for stationary sun paths. This deliberately does not
 * read the raster atlas, and never mutates the source mesh/material/instances.
 * Shader-deformed foliage/effects are outside this stationary-geometry oracle.
 * @internal Independent test oracle, outside the production renderer graph. */
export const traceArchitecturalSun = (
  scene: Scene,
  receiver: Vector3,
  towardSun: Vector3,
  distance = 2000,
) => {
  scene.updateMatrixWorld(true);
  const glass = architecturalTransmissionMeshes(scene);
  const opaque = architecturalOpaqueCasters(scene);
  const metadata = new Map<
    Mesh,
    {
      glass: boolean;
      material: MeshPhysicalMaterial | MeshStandardMaterial;
      closed: boolean;
    }
  >();
  const double = new MeshBasicMaterial({ side: DoubleSide });
  const objects: Mesh[] = [];
  const unique = new Set<Mesh>();
  for (const row of [
    ...glass.map((g) => ({ ...g, glass: true })),
    ...opaque.map((o) => ({ ...o, glass: false })),
  ]) {
    if (unique.has(row.mesh)) continue;
    unique.add(row.mesh);
    const original = row.mesh;
    const copy =
      original instanceof InstancedMesh
        ? new InstancedMesh(original.geometry, double, original.count)
        : new Mesh(original.geometry, double);
    if (copy instanceof InstancedMesh && original instanceof InstancedMesh) {
      copy.instanceMatrix = original.instanceMatrix;
      copy.instanceColor = original.instanceColor;
    }
    copy.matrixAutoUpdate = false;
    copy.matrix.copy(original.matrixWorld);
    copy.updateMatrixWorld(true);
    metadata.set(copy, {
      glass: row.glass,
      material: row.material,
      closed: row.glass && isClosedOpticalSurface(original.geometry),
    });
    objects.push(copy);
  }
  const sun = towardSun.clone().normalize(),
    ray = new Raycaster(
      receiver.clone().addScaledVector(sun, distance),
      sun.clone().negate(),
      0,
      distance - 0.001,
    );
  const energy: [number, number, number] = [1, 1, 1];
  let panes = 0,
    last = -Infinity,
    blocked = false;
  for (const hit of ray.intersectObjects(objects, false)) {
    const item = metadata.get(hit.object as Mesh)!;
    if (!item.glass) {
      blocked = true;
      energy.fill(0);
      break;
    }
    const world = hit.object.matrixWorld.clone();
    if (hit.object instanceof InstancedMesh && hit.instanceId !== undefined) {
      const instance = new Matrix4();
      hit.object.getMatrixAt(hit.instanceId, instance);
      world.multiply(instance);
    }
    const normal = hit
      .face!.normal.clone()
      .applyMatrix3(new Matrix3().getNormalMatrix(world))
      .normalize();
    if (item.closed && normal.dot(sun) <= 0) continue;
    if (Math.abs(hit.distance - last) < 0.00001) continue;
    last = hit.distance;
    const t = glassDirectTransmission(
      item.material as MeshPhysicalMaterial,
      normal.dot(sun),
    );
    const instanceTint = new Color(1, 1, 1);
    if (
      hit.object instanceof InstancedMesh &&
      hit.object.instanceColor &&
      hit.instanceId !== undefined
    )
      hit.object.getColorAt(hit.instanceId, instanceTint);
    const rgb = instanceTint.toArray();
    energy.forEach((value, i) => {
      energy[i] = value * t[i] * rgb[i];
    });
    panes++;
  }
  double.dispose();
  return { energy, panes, blocked };
};
