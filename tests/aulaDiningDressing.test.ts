import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Quaternion, Vector3 } from "three";
import {
  aulaDining,
  aulaRegistration,
} from "../src/neighborhood/aulaLayout.ts";
import {
  AULA_TABLE_TOP,
  aulaDiningDressingLayout,
} from "../src/neighborhood/aulaDiningDressingLayout.ts";
import { aulaDiningFrogPose } from "../src/neighborhood/aulaDiningFrogPose.ts";
import { plushFinGeometry } from "../src/frog/plushFinGeometry.ts";

const room = aulaRegistration(
  JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  ),
);
const layout = aulaDiningDressingLayout(room);
const corners = (p: {
  u: number;
  v: number;
  yaw: number;
  width: number;
  length: number;
}) =>
  [-1, 1].flatMap((x) =>
    [-1, 1].map((z) =>
      new Vector3((x * p.width) / 2, 0, (z * p.length) / 2)
        .applyAxisAngle(new Vector3(0, 1, 0), p.yaw)
        .add(new Vector3(p.u, 0, p.v)),
    ),
  );
const overlaps = (
  a: ReturnType<typeof corners>,
  b: ReturnType<typeof corners>,
  ya: number,
  yb: number,
) =>
  [ya, ya + Math.PI / 2, yb, yb + Math.PI / 2].every((angle) => {
    const axis = new Vector3(Math.cos(angle), 0, Math.sin(angle)),
      aa = a.map((p) => p.dot(axis)),
      bb = b.map((p) => p.dot(axis));
    return (
      Math.min(...aa) < Math.max(...bb) && Math.min(...bb) < Math.max(...aa)
    );
  });
test("each existing dining table receives one independently skewed off-centre thermos; all jug envelopes stay on the tabletop", () => {
  assert.deepEqual(
    layout.thermoses.map((p) => p.table.id),
    aulaDining(room).tables.map((p) => p.id),
  );
  assert.equal(new Set(layout.thermoses.map((p) => p.yaw.toFixed(3))).size, 6);
  assert.ok(layout.thermoses.every((p) => Math.hypot(p.u, p.v) > 0.07));
  for (const p of layout.thermoses) {
    // Includes handle, spout and bevel, not only the narrower body.
    for (const v of corners({
      ...p,
      u: p.u + 0.025 * Math.cos(p.yaw),
      v: p.v - 0.025 * Math.sin(p.yaw),
      width: 0.292,
      length: 0.16,
    })) {
      assert.ok(Math.abs(v.x) < p.table.width / 2 - 0.015);
      assert.ok(Math.abs(v.z) < p.table.length / 2 - 0.015);
    }
  }
  assert.deepEqual(aulaDiningDressingLayout(room), layout);
});
test("the varied meal is fully supported, packed without overlaps and clears Tibik's actual animated palms", () => {
  assert.deepEqual(
    layout.meal.map((p) => p.kind),
    ["plate", "bowl", "cup", "fork", "knife", "spoon", "napkins"],
  );
  assert.ok(
    layout.meal.every((p) => Math.abs(p.yaw) >= 0.1 && Math.abs(p.yaw) < 0.27),
  );
  const objects = [
    ...layout.meal,
    ...layout.thermoses
      .filter((p) => p.table.id === layout.hero.id)
      .map((p) => ({ ...p, kind: "thermos", width: 0.342, length: 0.342 })),
  ];
  for (const [i, p] of objects.entries()) {
    const a = corners(p);
    for (const v of a) {
      assert.ok(Math.abs(v.x) < layout.hero.width / 2 - 0.005);
      assert.ok(Math.abs(v.z) < layout.hero.length / 2 - 0.005);
    }
    for (const q of objects.slice(i + 1))
      assert.ok(
        !overlaps(a, corners(q), p.yaw, q.yaw),
        `${p.kind} overlaps ${q.kind}`,
      );
  }
  const g = plushFinGeometry(),
    vertices = g.attributes.position;
  try {
    for (let f = 0; f < 240; f++) {
      const frog = aulaDiningFrogPose(room, 3 + f / 30);
      for (const [i, side] of (["left", "right"] as const).entries()) {
        const rotation = frog.rotation
          .clone()
          .multiply(new Quaternion(...frog.handRotations[side]));
        for (let n = 0; n < vertices.count; n++) {
          const point = new Vector3()
            .fromBufferAttribute(vertices, n)
            .multiplyScalar(frog.scale)
            .applyQuaternion(rotation)
            .add(frog.hands[i])
            .sub(new Vector3(layout.hero.x, 0, layout.hero.z))
            .applyAxisAngle(new Vector3(0, 1, 0), -layout.hero.yaw);
          assert.ok(point.y >= AULA_TABLE_TOP - 1e-7, "palm through table");
          for (const p of objects) {
            const v = point
              .clone()
              .sub(new Vector3(p.u, AULA_TABLE_TOP, p.v))
              .applyAxisAngle(new Vector3(0, 1, 0), -p.yaw);
            assert.ok(
              Math.abs(v.x) > p.width / 2 + 0.002 ||
                Math.abs(v.z) > p.length / 2 + 0.002 ||
                v.y >
                  (p.kind === "thermos"
                    ? 0.33
                    : p.kind === "cup"
                      ? 0.1
                      : p.kind === "bowl"
                        ? 0.08
                        : 0.04),
              `palm clips ${p.kind} at ${f}`,
            );
          }
        }
      }
    }
  } finally {
    g.dispose();
  }
});
