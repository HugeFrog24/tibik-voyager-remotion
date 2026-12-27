import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { getInputProps, useCurrentFrame } from "remotion";
import { opticalSurfaceInventory } from "./opticalSurfaceInventory";
import { useArchitecturalLightTransport } from "./ArchitecturalLightTransport";
import {
  CubeCamera,
  HalfFloatType,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  PMREMGenerator,
  Vector3,
  WebGLCubeRenderTarget,
} from "three";

/** Local cubemap approximation, captured afresh for each requested movie frame. */
export const SceneReflections = ({
  lightingKey,
  probePosition,
  linearCapture = false,
}: {
  lightingKey?: string;
  probePosition?: Vector3;
  linearCapture?: boolean;
}) => {
  const architecturalTransport = getInputProps().__architecturalOptics === true;
  const architectural =
    architecturalTransport && getInputProps().__architecturalSunOnly !== true;
  useArchitecturalLightTransport(
    architecturalTransport,
    getInputProps().__auditArchitecturalOptics === true,
    lightingKey,
    getInputProps().__auditAtlasHashes === true,
  );
  const { gl, scene, camera } = useThree(),
    frame = useCurrentFrame();
  const resources = useMemo(() => {
    const cube = new WebGLCubeRenderTarget(256, { type: HalfFloatType });
    const probe = new CubeCamera(0.06, 1800, cube),
      pmrem = new PMREMGenerator(gl);
    return {
      cube,
      probe,
      pmrem,
      filtered: null as ReturnType<PMREMGenerator["fromCubemap"]> | null,
    };
  }, [gl]);
  useLayoutEffect(() => {
    scene.updateMatrixWorld(true);
    const hidden: { mesh: Mesh; visible: boolean }[] = [],
      materials = new Set<MeshStandardMaterial>();
    const eye = camera.getWorldPosition(new Vector3()),
      nearest = new Vector3();
    let distance = Infinity;
    const consider = (p: Vector3) => {
      const d = p.distanceToSquared(eye);
      if (d < distance) {
        distance = d;
        nearest.copy(p);
      }
    };
    const matrix = new Matrix4(),
      point = new Vector3();
    scene.traverse((object) => {
      if (architectural) {
        if (!object.visible) return;
        let parent = object.parent;
        while (parent) {
          if (!parent.visible) return;
          parent = parent.parent;
        }
      }
      if (!(object instanceof Mesh)) return;
      const glass = (
        Array.isArray(object.material) ? object.material : [object.material]
      ).filter(
        (m): m is MeshPhysicalMaterial =>
          m instanceof MeshPhysicalMaterial &&
          (m.transmission > 0 || m.userData.reflectionSurface),
      );
      if (architectural) {
        for (const m of Array.isArray(object.material)
          ? object.material
          : [object.material])
          if (
            m instanceof MeshStandardMaterial &&
            (m.metalness >= 0.5 ||
              m.userData.reflectionSurface ||
              (m instanceof MeshPhysicalMaterial && m.transmission > 0))
          )
            materials.add(m);
      }
      if (!glass.length) return;
      glass.forEach((m) => materials.add(m));
      hidden.push({ mesh: object, visible: object.visible });
      if (object instanceof InstancedMesh)
        for (let i = 0; i < object.count; i++) {
          object.getMatrixAt(i, matrix);
          consider(
            point
              .setFromMatrixPosition(matrix)
              .applyMatrix4(object.matrixWorld),
          );
        }
      else {
        object.geometry.computeBoundingSphere();
        consider(
          point
            .copy(object.geometry.boundingSphere!.center)
            .applyMatrix4(object.matrixWorld),
        );
      }
    });
    if (!materials.size) return;
    if (probePosition) resources.probe.position.copy(probePosition);
    else if (!Number.isFinite(distance)) resources.probe.position.copy(eye);
    else
      resources.probe.position
        .copy(nearest)
        .add(eye.clone().sub(nearest).normalize().multiplyScalar(0.8));
    const oldTarget = gl.getRenderTarget(),
      oldShadowUpdate = gl.shadowMap.autoUpdate,
      oldToneMapping = gl.toneMapping,
      oldAutoClear = gl.autoClear,
      oldClearColor = gl.autoClearColor,
      oldClearDepth = gl.autoClearDepth,
      oldClearStencil = gl.autoClearStencil;
    const previousEnvironments = new Map(
      [...materials].map((m) => [m, m.envMap]),
    );
    let captured = false;
    try {
      if (architectural) {
        // Keep real glass/metal/opaque mirrors in the capture. A sky-only
        // environment prevents recursive/previous-frame cubemap feedback while
        // retaining their real geometry, transmission and material hooks.
        materials.forEach((m) => {
          m.envMap = scene.environment;
          m.needsUpdate = true;
        });
      } else
        hidden.forEach(({ mesh }) => {
          mesh.visible = false;
        });
      // Capture linear HDR radiance, regardless of whether a postprocessing
      // composer has already disabled the main renderer's tone mapping.
      if (linearCapture || architectural) {
        gl.toneMapping = NoToneMapping;
        // EffectComposer disables automatic clearing on the shared renderer.
        // Each cube face needs fresh color/depth: otherwise the previous probe
        // position leaves stale depth and geometry in subsequent captures.
        gl.autoClear = true;
        gl.autoClearColor = true;
        gl.autoClearDepth = true;
        gl.autoClearStencil = true;
      }
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = true;
      resources.probe.update(gl, scene);
      const previousFiltered = resources.filtered;
      resources.filtered = resources.pmrem.fromCubemap(
        resources.cube.texture,
        linearCapture ? undefined : (resources.filtered ?? undefined),
      );
      materials.forEach((m) => {
        if (m.envMap !== resources.filtered!.texture) {
          m.envMap = resources.filtered!.texture;
          m.needsUpdate = true;
        }
      });
      if (linearCapture) previousFiltered?.dispose();
      captured = true;
    } finally {
      if (!captured)
        for (const [m, env] of previousEnvironments) {
          m.envMap = env;
          m.needsUpdate = true;
        }
      hidden.forEach(({ mesh, visible }) => {
        mesh.visible = visible;
      });
      gl.shadowMap.autoUpdate = oldShadowUpdate;
      gl.setRenderTarget(oldTarget);
      gl.toneMapping = oldToneMapping;
      gl.autoClear = oldAutoClear;
      gl.autoClearColor = oldClearColor;
      gl.autoClearDepth = oldClearDepth;
      gl.autoClearStencil = oldClearStencil;
    }
    if (getInputProps().__opticalAudit === true)
      console.log(
        "OPTICAL_SURFACE_INVENTORY:" +
          JSON.stringify({ frame, rows: opticalSurfaceInventory(scene) }),
      );
  }, [
    resources,
    gl,
    scene,
    camera,
    frame,
    lightingKey,
    probePosition,
    linearCapture,
    architectural,
    architecturalTransport,
  ]);
  useEffect(
    () => () => {
      resources.filtered?.dispose();
      resources.pmrem.dispose();
      resources.cube.dispose();
    },
    [resources],
  );
  return null;
};
