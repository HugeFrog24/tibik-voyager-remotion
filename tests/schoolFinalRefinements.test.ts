import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { LineCurve3, PerspectiveCamera, Vector3 } from "three";
import {
  ARRIVAL_CLOUD,
  arrivalCloudDensity,
  arrivalCloudOpacity,
} from "../src/neighborhood/arrivalCloudLayout.ts";
import { schoolArrivalCamera } from "../src/neighborhood/schoolArrivalLayout.ts";
import {
  schoolKatharinenCornerCamera,
  schoolKatharinenDeparturePlan,
} from "../src/neighborhood/schoolKatharinenCornerLayout.ts";
import { katharinenLayout } from "../src/neighborhood/katharinenLayout.ts";
import { plushWalkRoot, plushWalkPose } from "../src/frog/plushWalk.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
const data = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);

test("crane crosses faint world-space wisps, then clears them at lower altitude; nearer geometry occludes the cloud layer", () => {
  let peak = 0,
    insideDensity = 0;
  for (let f = 0; f <= 120; f++) {
    const t = f / 30,
      c = schoolArrivalCamera(data, t, {
        frogScale: 0.27,
        craneHeight: 4.8,
        orbitDegrees: 60,
      }),
      ray = c.target.clone().sub(c.eye),
      distance = ray.length();
    ray.normalize();
    const a = arrivalCloudOpacity(
      c.eye.toArray(),
      ray.toArray(),
      distance,
      t + 3,
    );
    assert.ok(a >= 0 && a <= ARRIVAL_CLOUD.maxOpacity);
    peak = Math.max(peak, a);
    insideDensity = Math.max(
      insideDensity,
      arrivalCloudDensity(c.eye.toArray(), t + 3),
    );
    assert.equal(
      arrivalCloudOpacity(c.eye.toArray(), ray.toArray(), 0, t + 3),
      0,
      "cloud must not be composited in front of nearer scene depth",
    );
    if (t >= 3) assert.equal(a, 0, "lower-altitude courtyard view stays hazy");
    assert.equal(
      arrivalCloudOpacity(c.eye.toArray(), ray.toArray(), distance, t + 3),
      a,
      "cloud depends on evaluation history",
    );
  }
  assert.ok(peak > 0.04 && peak < 0.12, "mist is absent or too opaque");
  assert.ok(
    insideDensity > 0.01,
    "camera never actually enters any cloud density",
  );
  const c = schoolArrivalCamera(data, 0, {
      frogScale: 0.27,
      craneHeight: 4.8,
      orbitDegrees: 60,
    }),
    ray = c.target.clone().sub(c.eye).normalize();
  assert.equal(
    arrivalCloudOpacity(c.eye.toArray(), ray.toArray(), 5, 3),
    0,
    "object before the cloud must remain unwashed",
  );
  const source = readFileSync(
    "src/neighborhood/SchoolArrivalClouds.tsx",
    "utf8",
  );
  assert.match(source, /readDepth\(uv\)/);
  assert.match(source, /EffectAttribute.DEPTH/);
  assert.doesNotMatch(source, /useFrame|Math.random|Date.now/);
});

test("outro shifts Tibik left and closer without changing northbound speed, direction or cadence", () => {
  const p = schoolKatharinenDeparturePlan(data),
    k = katharinenLayout(data),
    a = k.world(6 - (1.7 / (2.85 - 0.57)) * 0.575, 5.2),
    b = k.world(6 - (1.7 / (2.85 - 0.57)) * 0.575 + p.path.getLength(), 5.2),
    oldPath = new LineCurve3(
      new Vector3(a[0], 0, a[1]),
      new Vector3(b[0], 0, b[1]),
    );
  assert.deepEqual(p.settings, {
    scale: 0.27,
    start: -1.15,
    end: 7.4,
    steps: 18,
  });
  assert.ok(
    Math.abs((p.settings.end - p.settings.start) / p.settings.steps - 0.475) <
      1e-12,
  );
  const cruise =
    plushWalkRoot(p.path, p.settings, 4.99).position.distanceTo(
      plushWalkRoot(p.path, p.settings, 4.98).position,
    ) / 0.01;
  assert.ok(
    Math.abs(cruise - 1.7 / (2.85 - 0.57)) < 1e-8,
    "keep walking at the original cruise speed into the cut",
  );
  let oldX = 0,
    newX = 0;
  for (let f = 0; f <= 150; f++) {
    const t = f / 30,
      now = plushWalkRoot(p.path, p.settings, t),
      old = plushWalkRoot(oldPath, p.settings, t),
      prev = plushWalkRoot(p.path, p.settings, t - 0.001),
      oldPrev = plushWalkRoot(oldPath, p.settings, t - 0.001);
    assert.ok(Math.abs(now.yaw - old.yaw) < 1e-10);
    assert.ok(
      Math.abs(
        now.position.distanceTo(prev.position) -
          old.position.distanceTo(oldPrev.position),
      ) < 1e-10,
    );
    const view = schoolKatharinenCornerCamera(data, t),
      c = new PerspectiveCamera(view.fov, 1080 / 1920, 0.5, 3000);
    c.setViewOffset(
      1080,
      1920,
      (0.5 - safe.centerX) * 1080,
      (0.5 - safe.centerY) * 1920,
      1080,
      1920,
    );
    c.position.copy(view.eye);
    c.lookAt(view.target);
    c.updateMatrixWorld();
    const pose = plushWalkPose(p, t),
      before = old.position.clone().setY(pose.position.y);
    assert.ok(
      pose.position.distanceTo(c.position) <
        before.distanceTo(c.position) * 0.85,
      "translation does not give a clearly closer figure",
    );
    oldX += before.project(c).x;
    newX += pose.position.clone().project(c).x;
  }
  assert.ok(newX < oldX - 20, "figure did not shift clearly to the left");
});
