import assert from "node:assert/strict";
import test from "node:test";
import {
  captureExitCode,
  retryCapture,
} from "../scripts/lib/capture-retry.mjs";
test("browser crashes/startup timeouts can retry, while application failures stay fatal", () => {
  for (const text of [
    "Page crashed!",
    "Protocol error: Target closed",
    "Timed out after 180000ms while setting up the headless browser.",
  ])
    assert.equal(captureExitCode(Error(text)), 75);
  for (const text of [
    "Invalid geometry dimensions",
    "Composition missing",
    "TypeError: Cannot read property",
  ])
    assert.equal(captureExitCode(Error(text)), 1);
});
test("capture recovery is bounded and does not retry application failures or cancellation", () => {
  let calls = 0;
  const retries: number[] = [];
  retryCapture(
    () => (++calls < 3 ? 75 : 0),
    (attempt: number) => retries.push(attempt),
  );
  assert.equal(calls, 3);
  assert.deepEqual(retries, [2, 3]);
  for (const status of [1, null]) {
    calls = 0;
    assert.throws(() =>
      retryCapture(() => {
        calls++;
        return status;
      }),
    );
    assert.equal(calls, 1);
  }
  calls = 0;
  assert.throws(() =>
    retryCapture(() => {
      calls++;
      return 75;
    }),
  );
  assert.equal(calls, 3);
});
