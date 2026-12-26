import { BufferAttribute, BufferGeometry } from "three";

type Slice = {
  offset: number;
  count: number;
  type: "f32" | "u32";
  itemSize: number;
};
type GeometryRecord = Record<string, Slice>;
export type FoliageManifest = {
  generator: string;
  version: string;
  variants: {
    seed: number;
    bark: GeometryRecord[];
    leaves: GeometryRecord[];
  }[];
};
export const decodeFoliageGeometry = (
  manifest: FoliageManifest,
  binary: ArrayBuffer,
) => {
  if (
    manifest.generator !== "@dgreenheck/ez-tree" ||
    manifest.version !== "1.1.0"
  )
    throw new Error("Unexpected school foliage generator");
  const attributes = new Map<number, BufferAttribute>();
  const decode = (record: GeometryRecord) => {
    const g = new BufferGeometry();
    for (const [name, slice] of Object.entries(record)) {
      let a = attributes.get(slice.offset);
      if (!a) {
        const array =
          slice.type === "u32"
            ? new Uint32Array(binary, slice.offset, slice.count)
            : new Float32Array(binary, slice.offset, slice.count);
        a = new BufferAttribute(array, slice.itemSize);
        attributes.set(slice.offset, a);
      }
      if (name === "index") g.setIndex(a);
      else g.setAttribute(name, a);
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  };
  return manifest.variants.map((v) => ({
    bark: v.bark.map(decode),
    leaves: v.leaves.map(decode),
  }));
};

/** Fixed thresholds, no hysteresis: an out-of-order frame selects the same mesh. */
export const foliageDetailLevel = (distance: number, height: number) =>
  distance < Math.max(28, height * 5)
    ? 0
    : distance < Math.max(65, height * 12)
      ? 1
      : 2;
export const foliageSeed = (id: string) => {
  let seed = 2166136261;
  for (let i = 0; i < id.length; i++)
    seed = Math.imul(seed ^ id.charCodeAt(i), 16777619);
  return seed >>> 0;
};

// Measured from all four pinned bark variants and all three LODs, within 8mm
// of the normalized root. Canopies may overhang; the root flare must fit soil.
export const treeRootRadius = (crownRadius: number) =>
  0.128 * crownRadius + 0.08;
