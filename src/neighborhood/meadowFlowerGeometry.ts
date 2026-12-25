import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MeadowFlower } from "./hundewieseLayout.ts";

/** Small rooted 3D plants, normalized to height/radius one for instancing.
 * Curved petal ribbons, cup petals, spikes and compound umbels are original
 * geometry. Leaves/petals carry real local flutter anchors for every pass. */
export const meadowFlowerGeometry = (form: MeadowFlower["form"]) => {
  const parts: Record<"stem" | "leaf" | "petal" | "center", BufferGeometry[]> =
    { stem: [], leaf: [], petal: [], center: [] };
  const add = (
    part: keyof typeof parts,
    g: BufferGeometry,
    anchor: number[],
    phase: number,
  ) => {
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    const n = flat.getAttribute("position").count;
    flat.setAttribute(
      "leafAnchor",
      new Float32BufferAttribute(
        Array.from({ length: n }, () => anchor).flat(),
        3,
      ),
    );
    flat.setAttribute(
      "leafPhase",
      new Float32BufferAttribute(new Float32Array(n).fill(phase), 1),
    );
    parts[part].push(flat);
  };
  const sphere = (
    part: "petal" | "center",
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    phase: number,
  ) => {
    const g = new SphereGeometry(1, 6, 4);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    add(part, g, [x, y, z], phase);
  };
  const ribbon = (
    part: "leaf" | "petal",
    angle: number,
    y: number,
    length: number,
    width: number,
    rise: number,
    cup = false,
    x = 0,
    z = 0,
  ) => {
    const positions: number[] = [],
      uv: number[] = [],
      steps = 4;
    const vertex = (i: number, side: number) => {
      const t = i / steps,
        cross = side * width * Math.pow(Math.sin(Math.PI * t), 0.65);
      const r = 0.05 + t * length;
      positions.push(
        x + Math.cos(angle) * cross + Math.sin(angle) * r,
        y + rise * (cup ? t * t : Math.sin(Math.PI * t)),
        z - Math.sin(angle) * cross + Math.cos(angle) * r,
      );
      uv.push((side + 1) / 2, t);
    };
    for (let i = 0; i < steps; i++)
      for (const [j, side] of [
        [i, -1],
        [i + 1, -1],
        [i, 1],
        [i, 1],
        [i + 1, -1],
        [i + 1, 1],
      ])
        vertex(j, side);
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    add(part, g, [x, y, z], angle + y);
  };
  const stem = new CylinderGeometry(0.018, 0.033, 0.9, 5, 3);
  stem.translate(0, 0.45, 0);
  add("stem", stem, [0, 0, 0], 0);
  for (let i = 0; i < 3; i++)
    ribbon(
      "leaf",
      i * 2.4 + 0.5,
      0.22 + i * 0.16,
      0.67 - i * 0.08,
      0.22,
      0.065,
    );
  if (form === "daisy") {
    for (let i = 0; i < 9; i++)
      ribbon("petal", (i * Math.PI * 2) / 9, 0.92, 0.9, 0.2, 0.055);
    sphere("center", 0, 0.935, 0, 0.22, 0.025, 0.22, 0.2);
  } else if (form === "cup") {
    for (let i = 0; i < 5; i++)
      ribbon("petal", (i * Math.PI * 2) / 5, 0.78, 0.84, 0.51, 0.2, true);
    sphere("center", 0, 0.8, 0, 0.19, 0.025, 0.19, 0.5);
  } else if (form === "spire") {
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4,
        radius = 0.42 * (1 - i / 16);
      sphere(
        "petal",
        Math.sin(angle) * radius,
        0.61 + i * 0.032,
        Math.cos(angle) * radius,
        0.24 - i * 0.01,
        0.028,
        0.23 - i * 0.009,
        i / 12,
      );
    }
    sphere("center", 0, 0.98, 0, 0.1, 0.02, 0.1, 0.8);
  } else {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5,
        x = Math.sin(a) * 0.49,
        z = Math.cos(a) * 0.49,
        y = 0.89 + (i % 2) * 0.03;
      const branch = new CylinderGeometry(0.012, 0.018, 1, 4);
      const direction = new Vector3(x, y - 0.75, z);
      branch.scale(1, direction.length(), 1);
      branch.applyQuaternion(
        new Quaternion().setFromUnitVectors(
          new Vector3(0, 1, 0),
          direction.normalize(),
        ),
      );
      branch.translate(x / 2, (y + 0.75) / 2, z / 2);
      add("stem", branch, [0, 0, 0], i);
      for (let j = 0; j < 5; j++)
        ribbon(
          "petal",
          (j * Math.PI * 2) / 5,
          y,
          0.29,
          0.105,
          0.04,
          false,
          x,
          z,
        );
      sphere("center", x, y + 0.015, z, 0.085, 0.02, 0.085, i / 5);
    }
  }
  return Object.fromEntries(
    Object.entries(parts).map(([key, pieces]) => {
      const g = mergeGeometries(pieces, false)!;
      pieces.forEach((p) => p.dispose());
      g.computeBoundingBox();
      g.computeBoundingSphere();
      return [key, g];
    }),
  ) as Record<keyof typeof parts, BufferGeometry>;
};
