// Geometry-only adapter to the exact npm dependency. No EZ-Tree demo textures,
// browser globals or upstream animation are loaded into the movie bundle.
import { registerHooks } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as THREE from "three";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packageRoot = dirname(
  dirname(fileURLToPath(import.meta.resolve("@dgreenheck/ez-tree"))),
);
const version = JSON.parse(
  readFileSync(resolve(packageRoot, "package.json"), "utf8"),
).version;
if (version !== "1.1.0")
  throw new Error("Review the foliage adapter before changing EZ-Tree 1.1.0");
registerHooks({
  resolve(specifier, context, next) {
    if (
      context.parentURL?.includes("/@dgreenheck/ez-tree/src/lib/") &&
      specifier.startsWith(".")
    ) {
      if (specifier === "./textures")
        return {
          shortCircuit: true,
          url: 'data:text/javascript,export const getLeafTexture=()=>{throw Error("No demo textures")};export const getBarkTexture=getLeafTexture;',
        };
      if (specifier === "./presets/index")
        return {
          shortCircuit: true,
          url: 'data:text/javascript,export const loadPreset=()=>{throw Error("Use project recipes")};',
        };
      let path = fileURLToPath(new URL(specifier, context.parentURL));
      if (existsSync(path + ".js")) path += ".js";
      else if (existsSync(resolve(path, "index.js")))
        path = resolve(path, "index.js");
      return { shortCircuit: true, url: pathToFileURL(path).href };
    }
    return next(specifier, context);
  },
});
const { Tree } = await import(
  pathToFileURL(resolve(packageRoot, "src/lib/tree.js")).href
);
class GeometryTree extends Tree {
  rings = [];
  generateBranch(branch) {
    this.rings.push({
      start: this.branches.verts.length / 3,
      sections: branch.sectionCount,
      segments: branch.segmentCount,
    });
    super.generateBranch(branch);
  }
  createBranchesGeometry() {}
  createLeavesGeometry() {}
}
const out = resolve(root, "public/neighborhood/halle-oebisfelder/foliage");
mkdirSync(out, { recursive: true });
const chunks = [];
let offset = 0;
const buffer = (data, type, itemSize) => {
  const typed = type === "u32" ? new Uint32Array(data) : new Float32Array(data);
  const result = { offset, count: typed.length, type, itemSize };
  chunks.push(Buffer.from(typed.buffer));
  offset += typed.byteLength;
  return result;
};
const variants = [];
for (let variant = 0; variant < 4; variant++) {
  const tree = new GeometryTree();
  const o = tree.options;
  o.seed = 1837 + variant * 917;
  o.branch.length = { 0: 6, 1: 3.7, 2: 1.55, 3: 0.55 };
  o.branch.radius = { 0: 0.26, 1: 0.4, 2: 0.37, 3: 0.3 };
  o.branch.children = { 0: 14 + variant, 1: 7, 2: 5 };
  o.branch.start = { 1: 0.45, 2: 0.1, 3: 0.1 };
  o.branch.angle = { 1: 48 + variant * 5, 2: 55, 3: 52 };
  o.branch.sections = { 0: 10, 1: 6, 2: 4, 3: 3 };
  o.branch.segments = { 0: 8, 1: 5, 2: 4, 3: 3 };
  o.branch.gnarliness = { 0: 0.035, 1: 0.12, 2: 0.22, 3: 0.15 };
  o.branch.force.strength = 0.045;
  o.leaves.count = 5;
  o.leaves.start = 0.1;
  o.leaves.size = 0.48;
  o.leaves.sizeVariance = 0.35;
  tree.generate();
  const both = [...tree.branches.verts, ...tree.leaves.verts];
  let maxY = 0,
    maxRadius = 0;
  for (let i = 0; i < both.length; i += 3) {
    maxY = Math.max(maxY, both[i + 1]);
    maxRadius = Math.max(maxRadius, Math.hypot(both[i], both[i + 2]));
  }
  // Root stays exactly at zero; all variants fit the original height/radius.
  const normalize = (v) =>
    v.map((n, i) => n / (i % 3 === 1 ? maxY : maxRadius));
  const branch = new THREE.BufferGeometry();
  branch.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(normalize(tree.branches.verts), 3),
  );
  branch.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(tree.branches.uvs, 2),
  );
  branch.setIndex(tree.branches.indices);
  branch.computeVertexNormals();
  const barkAttributes = {
    position: buffer(branch.attributes.position.array, "f32", 3),
    normal: buffer(branch.attributes.normal.array, "f32", 3),
    uv: buffer(branch.attributes.uv.array, "f32", 2),
  };
  const bark = [1, 2, 3].map((stride) => {
    const indices = [];
    for (const ring of tree.rings)
      for (let i = 0; i < ring.sections; i += stride) {
        const end = Math.min(ring.sections, i + stride),
          n = ring.segments + 1;
        for (let j = 0; j < ring.segments; j++) {
          const a = ring.start + i * n + j,
            b = a + 1,
            c = ring.start + end * n + j,
            d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    return { ...barkAttributes, index: buffer(indices, "u32", 1) };
  });
  const allPositions = normalize(tree.leaves.verts);
  const protectedGroups = new Set();
  for (const [axis, sign] of [
    [0, 1],
    [0, -1],
    [1, 1],
    [2, 1],
    [2, -1],
  ]) {
    let extreme = -Infinity,
      winner = 0;
    for (let i = 0; i < allPositions.length / 3; i++)
      if (allPositions[i * 3 + axis] * sign > extreme) {
        extreme = allPositions[i * 3 + axis] * sign;
        winner = i;
      }
    protectedGroups.add(Math.floor(winner / 8));
  }
  const levels = [];
  for (const stride of [1, 2, 4]) {
    const positions = [],
      uvs = [],
      anchors = [],
      phases = [],
      indices = [];
    const count = allPositions.length / 12;
    // Keep the same skeleton and card size: no enlarged far-away balloon leaves.
    for (let card = 0; card < count; card++) {
      if (
        Math.floor(card / 2) % stride !== 0 &&
        !protectedGroups.has(Math.floor(card / 2))
      )
        continue;
      const start = card * 12,
        base = positions.length / 3;
      const anchor = [0, 1, 2].map(
        (n) => (allPositions[start + 3 + n] + allPositions[start + 6 + n]) / 2,
      );
      for (let v = 0; v < 4; v++) {
        positions.push(...allPositions.slice(start + v * 3, start + v * 3 + 3));
        anchors.push(...anchor);
        phases.push((card * 0.61803398875) % 1);
        uvs.push(
          ...tree.leaves.uvs.slice(card * 8 + v * 2, card * 8 + v * 2 + 2),
        );
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    levels.push({
      position: buffer(positions, "f32", 3),
      normal: buffer(g.attributes.normal.array, "f32", 3),
      uv: buffer(uvs, "f32", 2),
      leafAnchor: buffer(anchors, "f32", 3),
      leafPhase: buffer(phases, "f32", 1),
      index: buffer(indices, "u32", 1),
    });
    g.dispose();
  }
  branch.dispose();
  variants.push({
    seed: o.seed,
    options: JSON.parse(JSON.stringify(o)),
    bark,
    leaves: levels,
  });
}
writeFileSync(resolve(out, "trees.bin"), Buffer.concat(chunks));
writeFileSync(
  resolve(out, "EZ-TREE-LICENSE.txt"),
  readFileSync(resolve(packageRoot, "LICENSE")),
);
writeFileSync(
  resolve(out, "trees.json"),
  JSON.stringify(
    {
      generator: "@dgreenheck/ez-tree",
      version,
      coordinateSystem: "root zero; height 1; radial bound 1",
      lodDistances: [0, 65, 140],
      variants,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `Built ${variants.length} seeded EZ-Tree variants / 3 leaf LODs, ${(offset / 1024 / 1024).toFixed(2)} MiB`,
);
