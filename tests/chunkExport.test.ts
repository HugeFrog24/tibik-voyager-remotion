import assert from "node:assert/strict";
import test from "node:test";
import {
  planChunks,
  changedChunks,
  chunkSignature,
  concatEntry,
} from "../scripts/lib/chunk-plan.mjs";
import { schoolAudioGain } from "../src/schoolFilmAudio.ts";

test("15-second school export has three contiguous chunks and a partial final chunk; Voyager retains ten", () => {
  const p = planChunks({ durationInFrames: 480, fps: 30, seconds: 15 });
  assert.deepEqual(
    p.map((c) => [c.first, c.last, c.frames]),
    [
      [0, 179, 180],
      [180, 359, 180],
      [360, 449, 90],
    ],
  );
  assert.equal(
    planChunks({ durationInFrames: 480, fps: 30 }).at(-1)?.last,
    479,
  );
  assert.equal(planChunks({ durationInFrames: 1800, fps: 30 }).length, 10);
  assert.throws(() =>
    planChunks({ durationInFrames: 480, fps: 30, seconds: 17 }),
  );
  assert.throws(() =>
    planChunks({ durationInFrames: 480, fps: 30, seconds: 0.01 }),
  );
});
test("explicit edits invalidate only requested chunks, with size/fps/range/settings in cache signatures", () => {
  assert.equal(changedChunks(null, 3), null);
  assert.deepEqual([...changedChunks("none", 3)!], []);
  assert.deepEqual([...changedChunks("2", 3)!], [2]);
  assert.throws(() => changedChunks("3", 3));
  const chunk = { first: 360, last: 449 },
    settings = { width: 1080, height: 1920, fps: 30, crf: 18 };
  const hash = chunkSignature(settings, chunk);
  assert.notEqual(hash, chunkSignature(settings, { ...chunk, last: 479 }));
  assert.notEqual(hash, chunkSignature({ ...settings, fps: 24 }, chunk));
  assert.notEqual(hash, chunkSignature({ ...settings, width: 648 }, chunk));
  assert.notEqual(hash, chunkSignature({ ...settings, crf: 20 }, chunk));
  assert.equal(hash, chunkSignature(settings, { ...chunk }));
  assert.notEqual(
    chunkSignature({ ...settings, gl: "angle" }, chunk),
    chunkSignature({ ...settings, gl: "vulkan" }, chunk),
    "different GPU backends must not reuse cached pictures",
  );
  assert.equal(
    concatEntry("renders/teacher's shot.mp4"),
    "file 'renders/teacher'\\''s shot.mp4'",
  );
});
test("placeholder audio has outer fades only; chunk joins have continuous, identical gain", () => {
  assert.equal(schoolAudioGain(0, 15), 0);
  assert.equal(schoolAudioGain(15, 15), 0);
  for (const t of [6, 12]) {
    assert.equal(schoolAudioGain(t - 1 / 48000, 15), 0.32);
    assert.equal(schoolAudioGain(t + 1 / 48000, 15), 0.32);
  }
});
