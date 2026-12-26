import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { DirectionalLight, InstancedMesh, Mesh, Vector2, Vector3 } from "three";

/** Opt-in render diagnostics; observes production buffers without changing materials. */
export const RenderGeometryAudit = () => {
  const enabled = getInputProps().__geometryAudit === true;
  const frame = useCurrentFrame(),
    { width, height } = useVideoConfig(),
    previous = useRef(-1);
  useFrame(({ scene, gl, camera }) => {
    if (!enabled || previous.current === frame) return;
    previous.current = frame;
    const geometries = new Set<string>(),
      errors: string[] = [];
    let meshes = 0,
      indexed = 0,
      vertices = 0,
      indices = 0,
      instances = 0;
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      meshes++;
      if (!object.matrixWorld.elements.every(Number.isFinite))
        errors.push(`${object.name}: non-finite world matrix`);
      if (object instanceof InstancedMesh) {
        instances += object.count;
        if (object.count > object.instanceMatrix.count)
          errors.push(`${object.name}: instance capacity exceeded`);
        if (!object.instanceMatrix.array.every(Number.isFinite))
          errors.push(`${object.name}: non-finite instance matrix`);
      }
      const g = object.geometry;
      if (geometries.has(g.uuid)) return;
      geometries.add(g.uuid);
      const p = g.getAttribute("position");
      if (!p) return;
      vertices += p.count;
      for (let i = 0; i < p.count; i++)
        if (![p.getX(i), p.getY(i), p.getZ(i)].every(Number.isFinite)) {
          errors.push(`${object.name}: non-finite vertex ${i}`);
          break;
        }
      if (g.index) {
        indexed++;
        indices += g.index.count;
        if (g.index.count % 3)
          errors.push(`${object.name}: incomplete triangle`);
        for (let i = 0; i < g.index.count; i++) {
          const n = g.index.getX(i);
          if (!Number.isInteger(n) || n < 0 || n >= p.count) {
            errors.push(`${object.name}: out-of-range index ${n}/${p.count}`);
            break;
          }
        }
      } else if (p.count % 3)
        errors.push(`${object.name}: incomplete nonindexed triangle`);
    });
    const buffer = gl.getDrawingBufferSize(new Vector2());
    const directionalLights: Record<string, unknown>[] = [];
    scene.traverse((object) => {
      if (object instanceof DirectionalLight)
        directionalLights.push({
          direction: object
            .getWorldPosition(new Vector3())
            .sub(object.target.getWorldPosition(new Vector3()))
            .normalize()
            .toArray(),
          intensity: object.intensity,
          normalBias: object.shadow.normalBias,
          bias: object.shadow.bias,
          matrix: object.shadow.matrix.elements,
        });
    });
    console.log(
      "RENDER_GEOMETRY_AUDIT:" +
        JSON.stringify({
          frame,
          width,
          height,
          drawingBuffer: buffer.toArray(),
          directionalLights,
          cameraMatrix: camera.matrixWorld.elements,
          projectionMatrix: camera.projectionMatrix.elements,
          meshes,
          geometries: geometries.size,
          indexed,
          vertices,
          indices,
          instances,
          errors,
        }),
    );
    if (errors.length)
      throw Error(`Render geometry audit: ${errors.slice(0, 4).join("; ")}`);
    if (buffer.x < width || buffer.y < height)
      throw Error(
        `Insufficient WebGL backing resolution: ${buffer.x}x${buffer.y}`,
      );
  });
  return null;
};
