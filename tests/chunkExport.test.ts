import assert from "node:assert/strict";
import test from "node:test";
import {
  planChunks,
  changedChunks,
  chunkSignature,
  concatEntry,
  splitChunkAtCuts,
} from "../scripts/lib/chunk-plan.mjs";
import { normalizeCapturedFrames } from "../scripts/lib/frame-sequence.mjs";
import { schoolFilmRenderCuts } from "../src/neighborhood/schoolFilmSchedule.ts";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { schoolAudioGain } from "../src/schoolFilmAudio.ts";
import {
  requestedResolution,
  resolveRenderComposition,
} from "../scripts/lib/render-resolution.mjs";

test("native UHD output preserves framing, metadata and separate cache signatures", () => {
  const base = {
    width: 1080,
    height: 1920,
    fps: 30,
    durationInFrames: 2565,
    props: { showSafeArea: false },
  };
  assert.equal(resolveRenderComposition(base, null), base);
  assert.equal(requestedResolution(null, null), null);
  const uhd = resolveRenderComposition(
    base,
    requestedResolution("2160", "3840"),
  );
  assert.deepEqual(uhd, { ...base, width: 2160, height: 3840 });
  assert.equal(uhd.props, base.props);
  assert.equal(base.width, 1080);
  assert.notEqual(
    chunkSignature(base, { first: 0, last: 179 }),
    chunkSignature(uhd, { first: 0, last: 179 }),
  );
  for (const pair of [
    [null, "3840"],
    ["2160", null],
    ["2161", "3840"],
    ["0", "0"],
    ["NaN", "3840"],
  ] as const)
    assert.throws(() => requestedResolution(...pair));
  assert.throws(() =>
    resolveRenderComposition(base, requestedResolution("3840", "2160")),
  );
});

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

test("six-second chunks isolate every school shot while preserving all frames and Voyager ranges", () => {
  const cuts = schoolFilmRenderCuts(30, "full");
  assert.deepEqual(
    cuts,
    [
      0, 45, 345, 435, 705, 975, 1035, 1275, 1395, 1575, 1815, 1935, 2085, 2235,
      2415,
    ],
  );
  assert.deepEqual(splitChunkAtCuts({ first: 2160, last: 2339 }, cuts), [
    { first: 2160, last: 2234, frames: 75 },
    { first: 2235, last: 2339, frames: 105 },
  ]);
  const plan = planChunks({ durationInFrames: 2565, fps: 30 }),
    captured = plan.flatMap((p) => splitChunkAtCuts(p, cuts));
  assert.equal(
    captured.reduce((s, p) => s + p.frames, 0),
    2565,
  );
  captured.forEach((p, i) => {
    if (i) assert.equal(p.first, captured[i - 1].last + 1);
    assert.ok(!cuts.some((c) => c > p.first && c <= p.last));
  });
  assert.deepEqual(splitChunkAtCuts({ first: 0, last: 179 }, []), [
    { first: 0, last: 179, frames: 180 },
  ]);
  assert.throws(() => splitChunkAtCuts({ first: 0, last: 10 }, [2.5]));
});
test("subpass filenames normalize across decimal padding changes and replace stale captures", () => {
  const dir = mkdtempSync(join(tmpdir(), "school-frame-padding-"));
  try {
    writeFileSync(join(dir, "element-008.png"), "old frame");
    writeFileSync(join(dir, "element-8.png"), "new eight");
    writeFileSync(join(dir, "element-9.png"), "new nine");
    normalizeCapturedFrames(dir, 8, 9, 179);
    assert.deepEqual(readdirSync(dir).sort(), [
      "element-008.png",
      "element-009.png",
    ]);
    assert.equal(
      readFileSync(join(dir, "element-008.png"), "utf8"),
      "new eight",
    );
    assert.equal(
      readFileSync(join(dir, "element-009.png"), "utf8"),
      "new nine",
    );
    assert.throws(() => normalizeCapturedFrames(dir, -1, 9, 179));
  } finally {
    for (const p of readdirSync(dir)) unlinkSync(join(dir, p));
    rmdirSync(dir);
  }
});
