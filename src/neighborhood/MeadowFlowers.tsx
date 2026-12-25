import { useEffect, useMemo } from "react";
import {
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
} from "three";
import { useFoliageWindUniforms } from "./SchoolFoliage";
import { applyFoliageWind } from "./foliageWind";
import { foliageSeed } from "./foliageGeometry";
import { meadowFlowerGeometry } from "./meadowFlowerGeometry";
import type { MeadowFlower } from "./hundewieseLayout";

/** Static instance matrices; only the existing frame-derived wind uniforms move.
 * Four forms x four materials keep thousands of flowers in sixteen draw batches. */
export const MeadowFlowers = ({ flowers }: { flowers: MeadowFlower[] }) => {
  const uniforms = useFoliageWindUniforms();
  const batch = useMemo(() => {
    const group = new Group();
    group.name =
      "Dense seeded meadow flowers: varied forms, heights and colors";
    const materials = (["stem", "leaf", "petal", "center"] as const).map(
      (part) => {
        const leaf = part !== "stem",
          color = {
            stem: "#516734",
            leaf: "#718846",
            petal: "white",
            center: "#c2a34c",
          }[part];
        const surface = new MeshStandardMaterial({
          color,
          side: DoubleSide,
          roughness: 0.9,
        });
        const depth = new MeshDepthMaterial({
          depthPacking: RGBADepthPacking,
          side: DoubleSide,
        });
        const distance = new MeshDistanceMaterial({ side: DoubleSide });
        for (const m of [surface, depth, distance])
          applyFoliageWind(m, uniforms, leaf, m === surface);
        return { part, surface, depth, distance };
      },
    );
    for (const form of ["daisy", "cup", "spire", "umbel"] as const) {
      const plants = flowers.filter((f) => f.form === form),
        geometry = meadowFlowerGeometry(form);
      for (const m of materials) {
        const g = geometry[m.part],
          wind = new Float32Array(plants.length * 4),
          scales = new Float32Array(plants.length);
        g.setAttribute("plantWind", new InstancedBufferAttribute(wind, 4));
        g.setAttribute(
          "plantWindScale",
          new InstancedBufferAttribute(scales, 1),
        );
        const mesh = new InstancedMesh(g, m.surface, plants.length),
          object = new Object3D(),
          color = new Color();
        mesh.name = `${form}: ${m.part}`;
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.customDepthMaterial = m.depth;
        mesh.customDistanceMaterial = m.distance;
        plants.forEach((f, i) => {
          const seed = foliageSeed(f.id),
            yaw = (seed % 6283) / 1000;
          object.position.set(...f.position);
          object.rotation.set(0, yaw, 0);
          object.scale.set(f.radius, f.height, f.radius);
          object.updateMatrix();
          mesh.setMatrixAt(i, object.matrix);
          if (m.part === "petal") mesh.setColorAt(i, color.set(f.color));
          const amplitude = Math.min(0.09, f.height * 0.06) / f.radius;
          wind.set(
            [
              (Math.cos(yaw) * 0.9 - Math.sin(yaw) * 0.435) * amplitude,
              (Math.sin(yaw) * 0.9 + Math.cos(yaw) * 0.435) * amplitude,
              (seed % 10000) / 1000,
              0,
            ],
            i * 4,
          );
          scales[i] = f.windScale;
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
        if (mesh.boundingSphere) mesh.boundingSphere.radius += 0.15;
        group.add(mesh);
      }
    }
    return {
      group,
      dispose() {
        group.children.forEach((child) => {
          const mesh = child as InstancedMesh;
          mesh.geometry.dispose();
          mesh.dispose();
        });
        materials.forEach((m) => {
          m.surface.dispose();
          m.depth.dispose();
          m.distance.dispose();
        });
      },
    };
  }, [flowers, uniforms]);
  useEffect(() => () => batch.dispose(), [batch]);
  return <primitive object={batch.group} />;
};
