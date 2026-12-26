import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { schoolAudioGain, schoolBellEnvelope } from "../src/schoolFilmAudio.ts";
import { schoolFilmBellEvents } from "../src/neighborhood/schoolFilmSchedule.ts";
import { SCHOOL_BELL_DURATION_SECONDS } from "../src/neighborhood/schoolBellSchedule.ts";

const wav = (file: string) => {
  const b = readFileSync(file);
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  let fmt = 0,
    data = 0,
    size = 0;
  for (let at = 12; at < b.length; ) {
    const n = b.readUInt32LE(at + 4),
      id = b.toString("ascii", at, at + 4);
    if (id === "fmt ") fmt = at + 8;
    if (id === "data") {
      data = at + 8;
      size = n;
      break;
    }
    at += 8 + n + (n % 2);
  }
  assert.ok(fmt && data);
  const channels = b.readUInt16LE(fmt + 2),
    rate = b.readUInt32LE(fmt + 4),
    bits = b.readUInt16LE(fmt + 14);
  assert.equal(channels, 2);
  assert.ok(bits === 24 || bits === 32);
  const count = size / (bits / 8) / channels;
  const sample = (frame: number, channel: number) => {
    if (frame < 0 || frame >= count) return 0;
    const at = data + ((frame * channels + channel) * bits) / 8;
    return bits === 32 ? b.readFloatLE(at) : b.readIntLE(at, 3) / 8388608;
  };
  return { rate, count, sample };
};

test("the actual supplied bell plus extended ambience retain headroom without lowering the bell", () => {
  const bed = wav("public/audio/school-opening-placeholder.wav"),
    bell = wav("public/neighborhood/halle-oebisfelder/school-bell.wav"),
    bells = schoolFilmBellEvents(30, 1020).map((e) => e.frame / 30);
  assert.equal(bed.count / bed.rate, 34);
  let peak = 0,
    unduckedPeak = 0;
  for (const at of bells) {
    assert.ok(at + SCHOOL_BELL_DURATION_SECONDS < bed.count / bed.rate);
    for (let i = 0; i < bell.count; i++) {
      const t = at + i / bell.rate,
        f = t * bed.rate,
        lo = Math.floor(f),
        blend = f - lo;
      for (let ch = 0; ch < 2; ch++) {
        const ambient =
          bed.sample(lo, ch) * (1 - blend) + bed.sample(lo + 1, ch) * blend;
        const originalBell = bell.sample(i, ch);
        peak = Math.max(
          peak,
          Math.abs(originalBell + ambient * schoolAudioGain(t, 34, bells)),
        );
        unduckedPeak = Math.max(
          unduckedPeak,
          Math.abs(originalBell + ambient * 0.32),
        );
      }
    }
  }
  assert.ok(
    unduckedPeak > 1,
    "fixture should reproduce the original overlap overrun",
  );
  assert.ok(peak < 0.999, `mix peak ${peak}`);
});

test("ambience ducking is continuous at both ends of a full bell recording", () => {
  const at = 19,
    end = at + SCHOOL_BELL_DURATION_SECONDS;
  assert.equal(schoolAudioGain(at - 0.25, 28, [at]), 0.32);
  assert.equal(schoolAudioGain(at, 28, [at]), 0.048);
  assert.equal(schoolAudioGain(end, 28, [at]), 0.048);
  assert.ok(Math.abs(schoolAudioGain(end + 0.35, 28, [at]) - 0.32) < 1e-12);
  for (const t of [at - 0.25, at, end, end + 0.35])
    assert.ok(
      Math.abs(
        schoolAudioGain(t - 1 / 48000, 28, [at]) -
          schoolAudioGain(t + 1 / 48000, 28, [at]),
      ) < 0.00005,
    );
});

test("removing the break bell also removes its duck; the two-part afternoon opening uses ambience only", () => {
  const morning = schoolFilmBellEvents(30, 1020, 1).map((e) => e.frame / 30);
  const afternoon = schoolFilmBellEvents(30, 330, 2).map((e) => e.frame / 30);
  for (const t of [25, 28, 32])
    assert.equal(schoolAudioGain(t, 34, morning), 0.32);
  for (const t of [1, 3, 6, 10])
    assert.equal(schoolAudioGain(t, 11, afternoon), 0.32);
});

test("an assembly ending inside the gym bell fades only its tail, while complete rings keep their original level", () => {
  const gymEnvelope = schoolBellEnvelope(6);
  assert.equal(gymEnvelope.fadeOut, 0.25);
  for (const t of [0, 1, 3, 5.75]) assert.equal(gymEnvelope.gain(t), 1);
  assert.equal(gymEnvelope.gain(5.875), 0.5);
  assert.equal(gymEnvelope.gain(6), 0);
  for (const duration of [SCHOOL_BELL_DURATION_SECONDS, 9, 18]) {
    const fullEnvelope = schoolBellEnvelope(duration);
    assert.equal(fullEnvelope.fadeOut, 0);
    for (const t of [0, 3, 6, 8]) assert.equal(fullEnvelope.gain(t), 1);
  }
  const bed = wav("public/audio/school-opening-placeholder.wav"),
    bell = wav("public/neighborhood/halle-oebisfelder/school-bell.wav");
  let peak = 0;
  for (let i = 0; i < 6 * bell.rate; i++) {
    const t = i / bell.rate,
      f = (15 + t) * bed.rate,
      lo = Math.floor(f),
      blend = f - lo;
    for (let ch = 0; ch < 2; ch++) {
      const ambient =
        bed.sample(lo, ch) * (1 - blend) + bed.sample(lo + 1, ch) * blend;
      peak = Math.max(
        peak,
        Math.abs(
          bell.sample(i, ch) * gymEnvelope.gain(t) +
            ambient * schoolAudioGain(15 + t, 21, [15]),
        ),
      );
    }
  }
  assert.ok(peak < 0.999, `gym mix peak ${peak}`);
});
