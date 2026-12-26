import {
  Box3,
  InstancedMesh,
  Mesh,
  MeshPhysicalMaterial,
  type Object3D,
} from "three";

/** Observes actual material instances, including generated/instanced batches.
 * Counts are draw/instance units, not an inferred census of window apertures. */
export const opticalSurfaceInventory = (scene: Object3D) => {
  const rows: Record<string, unknown>[] = [];
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const path: string[] = [];
    let node: Object3D | null = object,
      visible = true;
    while (node) {
      visible &&= node.visible;
      path.unshift(
        node.name ||
          `${node.type}[${node.parent?.children.indexOf(node) ?? 0}]`,
      );
      node = node.parent;
    }
    for (const [slot, material] of (Array.isArray(object.material)
      ? object.material
      : [object.material]
    ).entries()) {
      const m = material as MeshPhysicalMaterial;
      const category =
        m.transmission > 0
          ? "physical-glass/transmission"
          : m.userData.reflectionSurface === true
            ? "mirror"
            : m.metalness >= 0.5 && m.roughness <= 0.5
              ? "reflective-metal/panel"
              : /glass|glaz|mirror|window|pane|fenster|spiegel/i.test(
                    object.name + " " + m.name,
                  )
                ? "named-optical-review"
                : material.transparent && material.opacity < 1
                  ? "opacity-only/effect-review"
                  : null;
      if (!category) continue;
      const p = object.geometry.getAttribute("position"),
        bounds = p
          ? new Box3()
              .setFromBufferAttribute(p)
              .applyMatrix4(object.matrixWorld)
          : null;
      rows.push({
        path: path.join(" / "),
        slot,
        category,
        visible,
        instances: object instanceof InstancedMesh ? object.count : 1,
        material: m.type,
        color: m.color?.getHexString(),
        roughness: m.roughness,
        metalness: m.metalness,
        transmission: m.transmission ?? 0,
        opacity: m.opacity,
        transparent: m.transparent,
        ior: m.ior,
        thickness: m.thickness,
        attenuationColor: m.attenuationColor?.getHexString(),
        attenuationDistance: Number.isFinite(m.attenuationDistance)
          ? m.attenuationDistance
          : null,
        castShadow: object.castShadow,
        receiveShadow: object.receiveShadow,
        shadowPolicy: !object.castShadow
          ? "omitted-from-shadow-map"
          : (object.customDepthMaterial?.userData.glassShadow ??
            (m.transmission > 0
              ? "opaque-default-depth:review"
              : "opaque-depth")),
        hasDepthOverride: !!object.customDepthMaterial,
        hasPointOverride: !!object.customDistanceMaterial,
        environmentAssigned: !!m.envMap,
        sourceVertices: p?.count ?? 0,
        bounds: bounds
          ? [...bounds.min.toArray(), ...bounds.max.toArray()]
          : null,
      });
    }
  });
  return rows;
};
