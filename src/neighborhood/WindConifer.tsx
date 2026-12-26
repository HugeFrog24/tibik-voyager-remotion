import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshDepthMaterial,
  MeshDistanceMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
} from "three";
import type { FoliagePlant } from "./sceneTypes";
import type { NeighborhoodData } from "./neighborhoodData";
import { checkedPlanting } from "./treePlanting";
import { useFoliageWindUniforms } from "./SchoolFoliage";
import { applyFoliageWind } from "./foliageWind";

/** Original layered spruce fronds. Root-anchored, frame-driven wind and the
 * identical bend in visible/depth/distance passes, using the existing foliage sun. */
export const WindConifer = ({
  data,
  plant,
}: {
  data: NeighborhoodData;
  plant: FoliagePlant;
}) => {
  const uniforms = useFoliageWindUniforms();
  const resources = useMemo(() => {
    const p = checkedPlanting(data, [plant])[0],
      positions: number[] = [],
      anchors: number[] = [],
      phases: number[] = [];
    const add = (
      a: number[],
      b: number[],
      c: number[],
      anchor: number[],
      phase: number,
    ) => {
      positions.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) {
        anchors.push(...anchor);
        phases.push(phase);
      }
    };
    for (let j = 0; j < 23; j++) {
      const y = 0.14 + j * 0.035,
        r = (1 - y) * 0.96,
        phase = j * 2.399;
      for (let k = 0; k < 15; k++) {
        const a = (k / 15) * Math.PI * 2 + phase,
          b = ((k + 1) / 15) * Math.PI * 2 + phase,
          rr = r * (0.89 + 0.1 * Math.sin(k * 17 + j * 31));
        const root = [0, y + 0.045, 0],
          v = [
            Math.cos(a) * rr,
            y - 0.025 - Math.sin(k * 3 + j) * 0.01,
            Math.sin(a) * rr,
          ],
          w = [Math.cos(b) * r, y - 0.018, Math.sin(b) * r];
        add(root, v, w, root, (j * 15 + k) * 0.134);
      }
    }
    const leaves = new BufferGeometry();
    leaves.setAttribute("position", new Float32BufferAttribute(positions, 3));
    leaves.setAttribute("leafAnchor", new Float32BufferAttribute(anchors, 3));
    leaves.setAttribute("leafPhase", new Float32BufferAttribute(phases, 1));
    leaves.computeVertexNormals();
    const bark = new CylinderGeometry(0.012, 0.075, 0.95, 8);
    bark.translate(0, 0.475, 0);
    const group = new Group(),
      materials: (
        | MeshStandardMaterial
        | MeshDepthMaterial
        | MeshDistanceMaterial
      )[] = [],
      geometries = [leaves, bark];
    geometries.forEach((g, i) => {
      g.setAttribute(
        "plantWind",
        new InstancedBufferAttribute(
          new Float32Array([0.09, 0.043, 2.7, 0]),
          4,
        ),
      );
      g.setAttribute(
        "plantWindScale",
        new InstancedBufferAttribute(new Float32Array([1]), 1),
      );
      const visible = new MeshStandardMaterial({
          color: i ? "#685b43" : "#687951",
          roughness: 0.96,
          side: DoubleSide,
        }),
        depth = new MeshDepthMaterial({
          depthPacking: RGBADepthPacking,
          side: DoubleSide,
        }),
        distance = new MeshDistanceMaterial({ side: DoubleSide });
      for (const m of [visible, depth, distance])
        applyFoliageWind(m, uniforms, !i, m === visible);
      materials.push(visible, depth, distance);
      const mesh = new InstancedMesh(g, visible, 1);
      mesh.setMatrixAt(
        0,
        new Matrix4()
          .makeScale(p.crownRadius, p.height, p.crownRadius)
          .setPosition(...p.position),
      );
      mesh.instanceMatrix.needsUpdate = true;
      mesh.customDepthMaterial = depth;
      mesh.customDistanceMaterial = distance;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      if (mesh.boundingSphere) mesh.boundingSphere.radius += 0.35;
      group.add(mesh);
    });
    group.name = `Guarded wind-driven spruce: ${p.id}`;
    return { group, materials, geometries };
  }, [data, plant, uniforms]);
  useEffect(
    () => () => {
      resources.geometries.forEach((g) => g.dispose());
      resources.materials.forEach((m) => m.dispose());
      resources.group.children.forEach((m) => (m as InstancedMesh).dispose());
    },
    [resources],
  );
  return <primitive object={resources.group} />;
};
