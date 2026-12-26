import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GRAVITY, gravitationalForce } from "../src/gravity.ts";
import { earthGravity, ballisticJumpHeight } from "../src/earthPhysics.ts";
import { simulate } from "../src/physics.ts";
import { schoolDrumLayout } from "../src/neighborhood/schoolDrumLayout.ts";
import { SCHOOL_DRUM_HITS } from "../src/schoolDrumBeats.ts";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { clawdPose } from "../src/characters/clawdLayout.ts";
import { Vector3 } from "three";

const near = (a: number, b: number, tolerance = 1e-10) =>
  assert.ok(Math.abs(a - b) < tolerance, `${a} vs ${b}`);

test("SI gravity obeys mass scaling and the inverse-square law, with exact requested local ground g", () => {
  assert.equal(GRAVITY.earthSurfaceAcceleration, 9.81);
  const f = gravitationalForce(3, 5, 2);
  near(f, (6.6743e-11 * 15) / 4, 1e-24);
  near(gravitationalForce(3, 5, 4), f / 4, 1e-24);
  near(gravitationalForce(6, 5, 2), f * 2, 1e-24);
  assert.equal(gravitationalForce(3, 5, 2), gravitationalForce(5, 3, 2));
  assert.equal(earthGravity(), 9.81);
  near(earthGravity(GRAVITY.earthMeanRadius), 9.81 / 4);
  near(
    earthGravity(1000),
    9.81 * (GRAVITY.earthMeanRadius / (GRAVITY.earthMeanRadius + 1000)) ** 2,
  );
  assert.equal(earthGravity(0, 3.7), 3.7);
  assert.equal(earthGravity(100, 0), 0);
  for (const args of [
    [-1, 2, 1],
    [1, 1, 0],
    [1, 1, Infinity],
    [NaN, 1, 1],
  ])
    assert.throws(
      () => gravitationalForce(...(args as [number, number, number])),
      RangeError,
    );
  assert.throws(() => earthGravity(-1), RangeError);
  assert.throws(() => earthGravity(0, -1), RangeError);
});

test("ballistic hops have gravity-derived launch speed, apex, landing and downward acceleration", () => {
  const T = 0.46,
    dt = 1 / 240,
    g = GRAVITY.earthSurfaceAcceleration;
  assert.equal(ballisticJumpHeight(-1, T), 0);
  assert.equal(ballisticJumpHeight(0, T), 0);
  assert.equal(ballisticJumpHeight(T, T), 0);
  assert.equal(ballisticJumpHeight(T + 1, T), 0);
  near(ballisticJumpHeight(T / 2, T), (g * T * T) / 8);
  near(
    (ballisticJumpHeight(dt, T) - ballisticJumpHeight(0, T)) / dt +
      0.5 * g * dt,
    (g * T) / 2,
  );
  for (let t = dt; t < T - dt; t += dt) {
    near(
      (ballisticJumpHeight(t + dt, T) -
        2 * ballisticJumpHeight(t, T) +
        ballisticJumpHeight(t - dt, T)) /
        dt ** 2,
      -g,
      1e-8,
    );
    near(ballisticJumpHeight(t, T), ballisticJumpHeight(T - t, T));
  }
  assert.throws(() => ballisticJumpHeight(0, 0), RangeError);
});

test("Clawd's actual world trajectory is ballistic and all four rendered feet clear terrain through each turn", () => {
  const data: NeighborhoodData = JSON.parse(
    readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
  );
  const dt = 1 / 240,
    feet = clawdPose("standing").legs;
  for (const hit of SCHOOL_DRUM_HITS) {
    for (let t = dt; t < 0.46 - dt && hit + t + dt < 4; t += dt) {
      const p = schoolDrumLayout(data, hit + t);
      near(
        (schoolDrumLayout(data, hit + t + dt).clawdPosition.y -
          2 * p.clawdPosition.y +
          schoolDrumLayout(data, hit + t - dt).clawdPosition.y) /
          dt ** 2,
        -9.81,
        1e-7,
      );
    }
    for (let t = 0; t <= 0.46 && hit + t < 4; t += dt) {
      const p = schoolDrumLayout(data, hit + t);
      for (const foot of feet)
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            const v = new Vector3(
              foot.foot[0] + (sx * foot.footSize[0]) / 2,
              0,
              foot.foot[2] + (sz * foot.footSize[2]) / 2,
            )
              .multiplyScalar(1.35)
              .applyAxisAngle(new Vector3(0, 1, 0), p.clawdYaw)
              .add(p.clawdPosition);
            assert.ok(v.y - terrainSurfaceHeight(data, v.x, v.z) >= 0.0039);
          }
    }
    const snapshot = schoolDrumLayout(data, hit + 0.2);
    schoolDrumLayout(data, hit + 0.4);
    schoolDrumLayout(data, 0);
    assert.deepEqual(schoolDrumLayout(data, hit + 0.2), snapshot);
  }
});

test("fixed-step rigid bodies use the shared field at all output rates, preserving contact bounds and replay", () => {
  const settings = { gravity: 9.81, restitution: 0.72, friction: 0.38 };
  const a = simulate(30, 241, settings),
    b = simulate(60, 481, settings);
  for (let f = 0; f < a.frames.length; f++)
    assert.deepEqual(a.frames[f], b.frames[f * 2]);
  const step = simulate(120, 2, settings);
  for (let i = 0; i < step.frames[0].length; i++) {
    const first = step.frames[0][i],
      next = step.frames[1][i];
    near(
      next.velocity[1] - first.velocity[1],
      -earthGravity(first.position[1]) / 120,
    );
  }
  for (const frame of a.frames)
    for (const body of frame) {
      assert.ok([...body.position, ...body.velocity].every(Number.isFinite));
      assert.ok(body.position[1] >= body.radius - 0.02);
      assert.ok(
        Math.hypot(body.position[0], body.position[2]) <=
          4.35 - body.radius + 0.02,
      );
    }
  assert.deepEqual(simulate(30, 241, settings), a);
  assert.equal(
    simulate(120, 2, { ...settings, gravity: 0 }).frames[1][0].velocity[1],
    0,
  );
});
