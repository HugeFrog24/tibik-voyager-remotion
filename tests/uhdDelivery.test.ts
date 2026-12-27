import assert from "node:assert/strict";
import test from "node:test";
import {
  validateUhdDeliverySource,
  validateRetainedDeliveryFrames,
} from "../scripts/lib/uhd-delivery-frames.mjs";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const target = {
  composition: "HalleSchoolMovieFull",
  width: 1080,
  height: 1920,
  fps: 30,
  frameCount: 2565,
  renderingVariant: "architectural-optics-v1",
};
const plan = [{ index: 0, first: 0, last: 179, frames: 180 }];
const source = {
  ...target,
  width: 2160,
  height: 3840,
  chunks: [{ ...plan[0], frameDir: "master-frames" }],
};

test("UHD delivery conversion accepts the exact same timed optical composition", () => {
  assert.doesNotThrow(() => validateUhdDeliverySource(source, target, plan));
});

test("approved native HD interior frames can be retained without changing their timed optics", () => {
  const dir = mkdtempSync(join(tmpdir(), "school-retained-"));
  const file = join(dir, "native.png");
  const bytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==",
    "base64",
  );
  writeFileSync(file, bytes);
  const config = { ...target, width: 1, height: 1 };
  const retained = {
    ...config,
    sourceVideoSha256: "a".repeat(64),
    frames: [
      {
        frame: 0,
        file,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      },
    ],
  };
  try {
    assert.doesNotThrow(() => validateRetainedDeliveryFrames(retained, config));
    for (const mismatch of [
      { width: 2 },
      { fps: 25 },
      { renderingVariant: "standard" },
      { composition: "Other" },
    ])
      assert.throws(() =>
        validateRetainedDeliveryFrames({ ...retained, ...mismatch }, config),
      );
    assert.throws(() =>
      validateRetainedDeliveryFrames(
        { ...retained, frames: [retained.frames[0], retained.frames[0]] },
        config,
      ),
    );
    assert.throws(() =>
      validateRetainedDeliveryFrames(
        { ...retained, frames: [{ ...retained.frames[0], frame: -1 }] },
        config,
      ),
    );
    assert.throws(() =>
      validateRetainedDeliveryFrames(
        {
          ...retained,
          frames: [{ ...retained.frames[0], frame: config.frameCount }],
        },
        config,
      ),
    );
    assert.throws(() =>
      validateRetainedDeliveryFrames(
        {
          ...retained,
          frames: [{ ...retained.frames[0], sha256: "0".repeat(64) }],
        },
        config,
      ),
    );
    assert.throws(() =>
      validateRetainedDeliveryFrames(
        { ...retained, width: 2 },
        { ...config, width: 2 },
      ),
    );
  } finally {
    unlinkSync(file);
    rmdirSync(dir);
  }
});
test("UHD delivery conversion rejects mismatched optics, timing, crop or frame ranges", () => {
  for (const mismatch of [
    { fps: 25 },
    { height: 2160 },
    { width: 1920 },
    { frameCount: 2550 },
    { renderingVariant: "standard" },
    { composition: "Other" },
  ])
    assert.throws(() =>
      validateUhdDeliverySource({ ...source, ...mismatch }, target, plan),
    );
  assert.throws(() =>
    validateUhdDeliverySource({ ...source, chunks: [] }, target, plan),
  );
  assert.throws(() =>
    validateUhdDeliverySource(
      { ...source, chunks: [{ ...source.chunks[0], last: 178 }] },
      target,
      plan,
    ),
  );
});
