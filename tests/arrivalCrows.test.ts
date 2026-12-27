import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { PerspectiveCamera, Vector3, Box3 } from "three";
import {
  createCrowWing,
  poseCrowWing,
} from "../src/characters/crowWingGeometry.ts";
import {
  crowWingPoint,
  CROW_WING_OUTLINE,
} from "../src/characters/crowLayout.ts";
import { arrivalCrowLayout } from "../src/neighborhood/arrivalCrowLayout.ts";
import { schoolArrivalCamera } from "../src/neighborhood/schoolArrivalLayout.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
const data = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  ),
  settings = { frogScale: 0.27, craneHeight: 4.8, orbitDegrees: 60 };

test("rendered wing mesh contains curved interior vertices and stable normals", () => {
  const wing = createCrowWing(1);
  try {
    assert.ok(wing.rest.length > 300);
    const index = (radius: number) =>
      wing.rest.reduce(
        (best, p, i) =>
          Math.hypot(p[0] - radius, p[1]) <
          Math.hypot(wing.rest[best][0] - radius, wing.rest[best][1])
            ? i
            : best,
        0,
      );
    const ids = [0, 0.2, 0.5, 0.82].map(index);
    let bend = 0;
    for (let f = 0; f < 60; f++) {
      poseCrowWing(wing, f / 60);
      const p = wing.geometry.attributes.position,
        n = wing.geometry.attributes.normal,
        points = ids.map((i) => new Vector3().fromBufferAttribute(p, i));
      bend = Math.max(
        bend,
        points[1]
          .clone()
          .sub(points[0])
          .angleTo(points[3].clone().sub(points[2])),
      );
      for (let i = 0; i < p.count; i++)
        assert.ok(
          [
            p.getX(i),
            p.getY(i),
            p.getZ(i),
            n.getX(i),
            n.getY(i),
            n.getZ(i),
          ].every(Number.isFinite),
        );
    }
    assert.ok(bend > 0.4, "rendered wing remains a rigid slab");
  } finally {
    wing.geometry.dispose();
  }
});

test("crow wings visibly bend at elbow and feather tips, rather than only rigidly rotate", () => {
  let maxBend = 0,
    maxTipResidual = 0;
  for (let f = 0; f < 120; f++) {
    const t = f / 60,
      a = crowWingPoint(0, 0, 1, t),
      b = crowWingPoint(0.2, 0, 1, t),
      c = crowWingPoint(0.5, 0, 1, t),
      d = crowWingPoint(0.82, 0, 1, t),
      inner = b.clone().sub(a).normalize(),
      outer = d.clone().sub(c).normalize();
    maxBend = Math.max(maxBend, inner.angleTo(outer));
    maxTipResidual = Math.max(
      maxTipResidual,
      d.distanceTo(a.clone().addScaledVector(inner, 0.82)),
    );
    for (const [r, z] of CROW_WING_OUTLINE) {
      const p = crowWingPoint(r, z, -1, t);
      assert.ok(p.toArray().every(Number.isFinite));
      const q = crowWingPoint(r, z, 1, t);
      assert.ok(Math.abs(p.x + q.x) < 1e-10 && Math.abs(p.y - q.y) < 1e-10);
    }
    const p = crowWingPoint(0.82, 0.04, 1, t);
    crowWingPoint(0.82, 0.04, 1, 100);
    assert.deepEqual(crowWingPoint(0.82, 0.04, 1, t), p);
  }
  assert.ok(maxBend > 0.45, "wing stays planar/rigid");
  assert.ok(maxTipResidual > 0.2, "outer-wing flex too small to see");
});

test("eight large crow passes cross in opposed directions at cloud altitude and clear camera/buildings", () => {
  const c = new PerspectiveCamera(54, 1080 / 1920, 0.15, 3000);
  c.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  const boxes = data.buildings.map((b: { roofs: number[] }) =>
    new Box3().setFromArray(b.roofs),
  );
  for (let f = 0; f <= 600; f++) {
    const t = f / 60,
      view = schoolArrivalCamera(data, t, settings),
      birds = arrivalCrowLayout(data, settings, t);
    assert.equal(birds.length, 8);
    for (let i = 0; i < birds.length; i++)
      for (let j = i + 1; j < birds.length; j++)
        assert.ok(
          birds[i].position.distanceTo(birds[j].position) > 2.0,
          "crow wing envelopes overlap",
        );
    for (const p of birds) {
      assert.ok(p.position.y > 62.8 && p.position.y < 132);
      assert.ok(p.position.distanceTo(view.eye) > 3, "crow/camera collision");
      for (const b of boxes)
        if (
          p.position.x > b.min.x - 1 &&
          p.position.x < b.max.x + 1 &&
          p.position.z > b.min.z - 1 &&
          p.position.z < b.max.z + 1
        )
          assert.ok(p.position.y - b.max.y > 3, "crow clips a source roof");
    }
  }
  let left = 0,
    right = 0;
  for (const bird of arrivalCrowLayout(data, settings, 0)) {
    const t = bird.crossing,
      view = schoolArrivalCamera(data, t, settings);
    c.position.copy(view.eye);
    c.lookAt(view.target);
    c.updateMatrixWorld();
    const now = arrivalCrowLayout(data, settings, t).find(
        (p) => p.crossing === t,
      )!,
      v = now.position.clone().project(c);
    assert.ok(
      Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8,
      "crossing misses the portrait frame",
    );
    const dx =
      arrivalCrowLayout(data, settings, t + 0.01)
        .find((p) => p.crossing === t)!
        .position.clone()
        .project(c).x - v.x;
    if (dx > 0) right++;
    else left++;
  }
  assert.ok(left >= 3 && right >= 3, "crows all cross in one direction");
});
