import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { clawdHopPose } from "../src/characters/clawdHop.ts";
import { CLAWD_JUMP_AIRTIME } from "../src/characters/clawdBounce.ts";
import { clawdPose } from "../src/characters/clawdLayout.ts";
import { gymRegistration } from "../src/neighborhood/schoolGymLayout.ts";
import {
  schoolGymClawdPose,
  schoolGymShotCamera,
} from "../src/neighborhood/schoolGymShotLayout.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";

test("every landing scatters visibly in two dimensions, holds still on the ground, and has ballistic horizontal travel", () => {
  const beats = [0.25, 1.3, 2.32, 3.35, 4.4, 5.4];
  for (const seed of [3, 7]) {
    const landings = beats.map((t) =>
      clawdHopPose(t + CLAWD_JUMP_AIRTIME, beats, () => 0.003, { seed }),
    );
    let prior = { x: 0, z: 0 };
    for (const [i, p] of landings.entries()) {
      const distance = Math.hypot(p.x - prior.x, p.z - prior.z);
      assert.ok(distance >= 0.32 - 1e-10 && distance <= 1.1 + 1e-10);
      assert.ok(
        Math.hypot(p.x, p.z) >= 0.34 - 1e-10 &&
          Math.hypot(p.x, p.z) <= 0.64 + 1e-10,
      );
      const held = clawdHopPose(beats[i] + 0.8, beats, () => 0.003, { seed });
      assert.ok(
        Math.hypot(p.x - held.x, p.z - held.z) < 1e-12,
        "foot sliding during ground hold",
      );
      prior = p;
      const t = beats[i] + 0.2,
        dt = 0.001,
        a = clawdHopPose(t - dt, beats, () => 0, { seed }),
        b = clawdHopPose(t, beats, () => 0, { seed }),
        c = clawdHopPose(t + dt, beats, () => 0, { seed });
      assert.ok(
        Math.abs((c.x - 2 * b.x + a.x) / dt ** 2) < 1e-8 &&
          Math.abs((c.z - 2 * b.z + a.z) / dt ** 2) < 1e-8,
      );
    }
    const xs = landings.map((p) => p.x),
      zs = landings.map((p) => p.z);
    assert.ok(
      Math.max(...xs) - Math.min(...xs) > 0.6 &&
        Math.max(...zs) - Math.min(...zs) > 0.6,
      "scatter collapsed to a short line",
    );
    const steps = landings.map((p, i) => {
      const a = i ? landings[i - 1] : { x: 0, z: 0 };
      return Math.hypot(p.x - a.x, p.z - a.z);
    });
    assert.ok(
      Math.max(...steps) - Math.min(...steps) > 0.2,
      "uniform marching step lengths",
    );
    console.log(
      "Clawd landing scatter",
      seed,
      landings.map((p) => [p.x, p.z]),
    );
  }
});

test("hop turns vary, preserve landing heading, never rotate on the ground, and use 9.81 m/s²", () => {
  const beats = [0.25, 1.3, 2.32, 3.35, 4.4, 5.4];
  for (const seed of [3, 7]) {
    const turns = beats.map((t) => {
      const p = clawdHopPose(t + CLAWD_JUMP_AIRTIME, beats, () => 0, { seed });
      return p.endYaw - p.startYaw;
    });
    assert.equal(new Set(turns.map((a) => a.toFixed(3))).size, beats.length);
    assert.ok(turns.some((a) => a < 0) && turns.some((a) => a > 0));
    assert.ok(turns.every((a) => Math.abs(Math.abs(a) - Math.PI / 2) > 0.02));
    for (const t of beats) {
      const p = (s: number) => clawdHopPose(s, beats, () => 0.003, { seed });
      const landing = p(t + CLAWD_JUMP_AIRTIME);
      assert.ok(Math.abs(landing.hop) < 1e-12);
      assert.ok(Math.abs(landing.yaw - p(t + 0.8).yaw) < 1e-12);
      assert.ok(Math.abs(p(t + 1e-4).yaw - p(t).yaw) < 1e-7);
      for (let a = 0.01; a < CLAWD_JUMP_AIRTIME - 0.01; a += 0.01) {
        const dt = 0.001;
        assert.ok(
          Math.abs(
            (p(t + a + dt).height -
              2 * p(t + a).height +
              p(t + a - dt).height) /
              dt ** 2 +
              9.81,
          ) < 1e-6,
        );
      }
    }
  }
});
test("gym Clawd's full turned foot/body envelope clears floor, walls, ceiling and existing perimeter fixtures", () => {
  const r = gymRegistration(
      JSON.parse(
        readFileSync(
          "public/neighborhood/halle-oebisfelder/scene.json",
          "utf8",
        ),
      ),
    ),
    feet = clawdPose("standing").legs;
  let visible = 0;
  const camera = new PerspectiveCamera(74, 1080 / 1920, 0.025, 200);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  for (let f = 0; f < 360; f++) {
    const p = schoolGymClawdPose(r, f / 60),
      v = new Vector3(...p.position);
    for (const foot of feet)
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const q = new Vector3(
            foot.foot[0] + (x * foot.footSize[0]) / 2,
            0,
            foot.foot[2] + (z * foot.footSize[2]) / 2,
          )
            .multiplyScalar(p.scale)
            .applyAxisAngle(new Vector3(0, 1, 0), p.yaw)
            .add(v);
          assert.ok(
            q.y >= 0.002999 &&
              q.x > 2 &&
              q.x < r.width - 2 &&
              q.z > 2 &&
              q.z < r.length - 2,
          );
        }
    assert.ok(
      v.y + 0.54 * p.scale < Math.min(r.ceilingWest, r.ceilingEast) - 0.5,
    );
    const c = schoolGymShotCamera(r, f / 60);
    camera.position.fromArray(c.eye);
    camera.lookAt(new Vector3(...c.target));
    camera.updateMatrixWorld();
    for (const x of [-0.425, 0.425])
      for (const y of [0, 0.545])
        for (const z of [-0.115, 0.115]) {
          const corner = new Vector3(x, y, z)
            .multiplyScalar(p.scale)
            .applyAxisAngle(new Vector3(0, 1, 0), p.yaw)
            .add(v)
            .project(camera);
          assert.ok(
            Math.abs(corner.x) < 0.99,
            `Clawd silhouette clipped at ${f}: ${corner.x}`,
          );
        }
    const screen = v
      .clone()
      .add(new Vector3(0, 0.35 * p.scale, 0))
      .project(camera);
    if (
      Math.abs(screen.x) < 0.85 &&
      screen.y < 0.72 &&
      screen.y > -0.3 &&
      screen.z < 1
    )
      visible++;
  }
  assert.ok(
    visible >= 240,
    `only ${visible} safe gym frames (minimum four seconds)`,
  );
});
