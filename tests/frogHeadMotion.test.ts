import assert from "node:assert/strict";
import test from "node:test";
import { FLIGHT_DURATION } from "../src/frog/flightPath.ts";
import { headObservationAt, headRotationAt } from "../src/frog/headMotion.ts";

test("curious head turns read promptly, pause, and stay continuous across cuts", () => {
  let maximumStep = 0;
  let maximumYaw = 0;
  for (let frame = 0; frame < FLIGHT_DURATION * 120; frame++) {
    const seconds = frame / 120;
    const current = headObservationAt(seconds);
    const next = headObservationAt(seconds + 1 / 120);
    maximumStep = Math.max(maximumStep, ...current.map((value, index) => Math.abs(next[index] - value)));
    maximumYaw = Math.max(maximumYaw, Math.abs(current[1]));
    assert.ok(Math.abs(current[0]) <= 0.141);
    assert.ok(Math.abs(current[2]) <= 0.121);
  }
  assert.ok(maximumYaw >= 0.47 && maximumYaw <= 0.481);
  assert.ok(headObservationAt(1.65)[1] > 0.45);
  assert.ok(headRotationAt(1.65)[1] > 0.54);
  assert.ok(Math.abs(headRotationAt(1.65)[2]) > 0.14);
  assert.ok(Math.abs(headObservationAt(2.5)[1] - headObservationAt(1.65)[1]) < 0.001);
  assert.ok(maximumStep < 0.008);
  for (const cut of [6, 12, 18, 24, 30, 36, 42, 48]) {
    const before = headRotationAt(cut - 1 / 30);
    const after = headRotationAt(cut);
    assert.ok(Math.max(...before.map((value, index) => Math.abs(after[index] - value))) < 0.008);
  }
});
