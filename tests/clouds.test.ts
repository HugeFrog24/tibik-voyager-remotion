import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping } from "three";
import {
  SCHOOL_CLOUDS as C,
  cloudDensityField,
  cloudDrift,
} from "../src/neighborhood/cloudField.ts";
import {
  createAtmosphereSky,
  updateAtmosphereSky,
  disposeAtmosphereSky,
} from "../src/neighborhood/atmosphereSky.ts";
import { atmosphereState } from "../src/neighborhood/atmosphereState.ts";
import { sampleCloudDensity, cloudOpacity } from "./helpers/cloudOptics.ts";

test("cloud field has a stable seeded fingerprint and a mixture of air, wisps and dense cores", () => {
  const data = cloudDensityField();
  assert.equal(data.length, C.size ** 3);
  assert.equal(
    createHash("sha256").update(data).digest("hex"),
    "a7f68f1ca203a78e67e8dfb2d016c445b9c3b1fd9ce492b84202bcf23f6ee7ff",
  );
  const count = (min: number, max: number) =>
    data.reduce((n, v) => n + Number(v >= min && v <= max), 0) / data.length;
  assert.ok(count(0, 0) > 0.4 && count(0, 0) < 0.85);
  assert.ok(count(1, 80) > 0.1);
  assert.ok(count(180, 255) > 0.005);
  assert.equal(sampleCloudDensity(0, C.base, 0, 0), 0);
  assert.equal(sampleCloudDensity(0, C.base + C.depth, 0, 0), 0);
});

test("world-fixed clouds advect with the wind continuously across the repeat seam", () => {
  const points = [
    [417, 650, -733],
    [-1075, 720, 1926],
    [1700, 800, 400],
  ];
  for (const [x, y, z] of points) {
    const expected = sampleCloudDensity(x, y, z, 4);
    assert.ok(
      Math.abs(
        expected - sampleCloudDensity(x + C.period, y, z - C.period, 4),
      ) < 1e-12,
    );
    assert.ok(
      Math.abs(
        expected -
          sampleCloudDensity(x + C.wind[0] * 19, y, z + C.wind[1] * 19, 23),
      ) < 1e-12,
    );
  }
  for (const t of [0, 1e6, 31449600, -22]) {
    const before = cloudDrift(t),
      after = cloudDrift(t + 1 / 30);
    for (let i = 0; i < 2; i++) {
      const delta = (after[i] - before[i] + 1) % 1;
      assert.ok(Math.abs(delta - C.wind[i] / C.period / 30) < 1e-11);
    }
  }
  for (let z = -1800; z <= 1800; z += 120) {
    const left = sampleCloudDensity(-0.001, 730, z, 0),
      right = sampleCloudDensity(0.001, 730, z, 0);
    assert.ok(
      Math.abs(left - right) < 0.0002,
      "periodic noise has no hard wrap edge",
    );
  }
});

test("cloud optical integration stays translucent, has clear gaps and resolves without step discontinuities", () => {
  let min = 1,
    max = 0,
    error = 0;
  for (let az = 0; az < 360; az += 12)
    for (const e of [8, 20, 45, 75]) {
      const a = (az * Math.PI) / 180,
        p = (e * Math.PI) / 180,
        ray = [
          Math.sin(a) * Math.cos(p),
          Math.sin(p),
          -Math.cos(a) * Math.cos(p),
        ];
      const opacity = cloudOpacity([0, 12, 0], ray, 0, 128);
      min = Math.min(min, opacity);
      max = Math.max(max, opacity);
      assert.ok(opacity >= 0 && opacity <= C.maxOpacity);
      error = Math.max(
        error,
        Math.abs(opacity - cloudOpacity([0, 12, 0], ray, 0, 256)),
      );
    }
  assert.ok(min < 0.005 && max > 0.5);
  assert.ok(error < 0.018, `128/256 step opacity difference ${error}`);
  assert.equal(cloudOpacity([0, 12, 0], [0, -1, 0], 0), 0);
});

test("cloud uniforms replay exactly after out-of-order frame and date changes, with independent GPU texture lifetimes", () => {
  const a = createAtmosphereSky(),
    b = createAtmosphereSky();
  const ta = a.material.uniforms.cloudVolume.value,
    tb = b.material.uniforms.cloudVolume.value;
  assert.notEqual(ta, tb);
  assert.equal(ta.image.data, tb.image.data);
  assert.equal(ta.colorSpace, NoColorSpace);
  assert.equal(ta.wrapS, RepeatWrapping);
  assert.equal(ta.wrapR, RepeatWrapping);
  assert.equal(ta.minFilter, LinearMipmapLinearFilter);
  const noon = atmosphereState(
    new Date("2026-05-13T13:00:00+02:00"),
    51.474116,
    11.9173178,
  );
  const state = (seconds: number) => {
    updateAtmosphereSky(a, noon, seconds);
    return JSON.stringify([
      a.material.uniforms.cloudDrift.value,
      a.material.uniforms.cloudDaylight.value,
      a.material.uniforms.cloudSunColor.value,
    ]);
  };
  const expected = new Map([0, 3, 8.5, 33, 66.999].map((t) => [t, state(t)]));
  for (const t of [33, 0, 66.999, 8.5, 3, 33])
    assert.equal(state(t), expected.get(t));
  let disposed = 0;
  ta.addEventListener("dispose", () => disposed++);
  disposeAtmosphereSky(a);
  assert.equal(disposed, 1);
  assert.equal(tb.image.data.length, C.size ** 3);
  disposeAtmosphereSky(b);
});
