import assert from "node:assert/strict";
import test from "node:test";
import { BLINK_STARTS, blinkAmount } from "../src/frog/blink.ts";
import { FLIGHT_DURATION } from "../src/frog/flightPath.ts";

test("seeded blink schedule covers the full film at varied casual intervals", () => {
  assert.ok(BLINK_STARTS[0] < 2);
  assert.ok(FLIGHT_DURATION - BLINK_STARTS.at(-1)! < 6);
  const gaps = BLINK_STARTS.slice(1).map((start, index) => start - BLINK_STARTS[index]);
  assert.ok(gaps.every((gap) => gap >= 3.1 && gap <= 5.7));
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 0.5);
});

test("each blink closes, briefly holds, and reopens without changing with FPS", () => {
  for (const start of BLINK_STARTS) {
    assert.equal(blinkAmount(start), 0);
    assert.equal(blinkAmount(start + 0.095), 1);
    assert.equal(blinkAmount(start + 0.24), 0);
    assert.equal(blinkAmount(start + 0.4), 0);
  }
  for (const fps of [30, 60]) {
    for (const start of BLINK_STARTS) {
      const firstFrame = Math.ceil(start * fps);
      const samples = Array.from({ length: Math.ceil(0.24 * fps) + 1 }, (_, index) => blinkAmount((firstFrame + index) / fps));
      assert.ok(Math.max(...samples) > 0.8);
    }
  }
});
