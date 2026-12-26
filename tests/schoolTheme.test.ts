import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { createHash } from "node:crypto";
import {
  SCHOOL_THEME_AUDIO,
  SCHOOL_FULL_THEME_AUDIO,
  schoolThemeMix,
} from "../src/schoolThemeAudio.ts";
import { unexpectedSilences } from "../scripts/lib/silence-intervals.mjs";

test("the supplied theme keeps headroom, ends with a release and restarts on a separate section pickup", () => {
  assert.ok(existsSync(`public/${SCHOOL_THEME_AUDIO.file}`));
  assert.ok(SCHOOL_THEME_AUDIO.gain <= 0.5 && SCHOOL_THEME_AUDIO.gain > 0);
  assert.equal(schoolThemeMix(1).cue.sourceIn, 1.5);
  assert.ok(schoolThemeMix(2).cue.sourceIn > 34);
  for (const part of [1, 2] as const) {
    const cue = schoolThemeMix(part).cue,
      mix = schoolThemeMix(part);
    assert.equal(mix.sourceStart, 0);
    assert.equal(mix.gain, 1, "prepared audio already has its gain baked in");
    assert.equal(mix.file, cue.file);
    assert.ok(cue.seconds - (cue.sourceOut - cue.sourceIn) >= 0.79);
  }
  // Central legacy tracks stay mounted and explicitly inherit the theme-only mute.
  const source = readFileSync(
    "src/neighborhood/SchoolMovieTimeline.tsx",
    "utf8",
  );
  assert.match(
    source,
    /<SchoolScheduledBells[^>]*muted=\{SCHOOL_THEME_AUDIO.enabled\}/,
  );
  assert.match(
    source,
    /<SchoolDrumAudio[^>]*muted=\{SCHOOL_THEME_AUDIO.enabled\}/,
  );
  assert.match(
    source,
    /muted=\{SCHOOL_THEME_AUDIO.enabled\}[\s\S]*SCHOOL_PLACEHOLDER_AUDIO/,
  );
  for (const path of ["SchoolScheduledBells", "SchoolDrumAudio"]) {
    const component = readFileSync(`src/neighborhood/${path}.tsx`, "utf8");
    assert.match(component, /muted = false/);
    assert.match(component, /muted=\{muted\}/);
  }
});

test("the 85.5-second full composition keeps one music source across the act boundary with only the final fade", () => {
  const root = readFileSync("src/Root.tsx", "utf8"),
    full = readFileSync("src/neighborhood/SchoolMovieFull.tsx", "utf8");
  assert.match(
    root,
    /id="HalleSchoolMovieFull"[^>]*durationInFrames=\{2565\}[^>]*fps=\{30\}[^>]*width=\{1080\}[^>]*height=\{1920\}/,
  );
  assert.equal((full.match(/<Html5Audio/g) || []).length, 1);
  assert.equal(
    (full.match(/includeAudio=\{!SCHOOL_THEME_AUDIO.enabled\}/g) || []).length,
    2,
  );
  assert.equal(SCHOOL_FULL_THEME_AUDIO.sourceStart, 0);
  assert.equal(SCHOOL_FULL_THEME_AUDIO.file, SCHOOL_THEME_AUDIO.file);
  assert.ok(SCHOOL_FULL_THEME_AUDIO.fadeOut >= 1);
  assert.equal(SCHOOL_FULL_THEME_AUDIO.fadeOut, 2);
  assert.match(full, /from=\{32\.5 \* fps\}/);
});

test("prepared theme files have exact sample lengths, real decaying release audio and matching provenance", () => {
  const manifest = JSON.parse(
    readFileSync("public/audio/school-theme-edits.json", "utf8"),
  );
  for (const part of [1, 2] as const) {
    const cue = schoolThemeMix(part).cue,
      bytes = readFileSync(`public/${cue.file}`),
      entry = manifest.edits.find((e: { part: number }) => e.part === part);
    assert.equal(
      entry.sha256,
      createHash("sha256").update(bytes).digest("hex"),
    );
    assert.equal(entry.sourceIn, cue.sourceIn);
    assert.equal(entry.sourceOut, cue.sourceOut);
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    let data: Buffer | undefined;
    for (let at = 12; at + 8 <= bytes.length; ) {
      const name = bytes.toString("ascii", at, at + 4),
        size = bytes.readUInt32LE(at + 4);
      if (name === "fmt ") {
        assert.equal(bytes.readUInt16LE(at + 8), 1);
        assert.equal(bytes.readUInt16LE(at + 10), 2);
        assert.equal(bytes.readUInt32LE(at + 12), 48000);
        assert.equal(bytes.readUInt16LE(at + 22), 16);
      }
      if (name === "data") data = bytes.subarray(at + 8, at + 8 + size);
      at += 8 + size + (size % 2);
    }
    assert.ok(data);
    assert.equal(data.length, cue.seconds * 48000 * 4);
    const sample = (frame: number, channel = 0) =>
      data!.readInt16LE(frame * 4 + channel * 2) / 32768;
    const rms = (start: number, end: number) => {
      let sum = 0;
      for (let f = Math.round(start * 48000); f < Math.round(end * 48000); f++)
        sum += sample(f) ** 2;
      return Math.sqrt(sum / Math.round((end - start) * 48000));
    };
    const dryEnd = cue.sourceOut - cue.sourceIn;
    assert.ok(
      rms(dryEnd + 0.02, dryEnd + 0.12) > 0.0001,
      "release is silent padding",
    );
    assert.ok(
      rms(cue.seconds - 0.1, cue.seconds) <
        rms(dryEnd + 0.02, dryEnd + 0.12) / 8,
    );
    let peak = 0;
    for (let frame = 0; frame < cue.seconds * 48000; frame++)
      peak = Math.max(
        peak,
        Math.abs(sample(frame)),
        Math.abs(sample(frame, 1)),
      );
    assert.ok(peak < 0.85, `prepared music clips: ${peak}`);
    assert.equal(sample(cue.seconds * 48000 - 1), 0);
  }
});

test("audio dropout checks preserve authored rests but reject new or extended holes", () => {
  assert.deepEqual(
    unexpectedSilences(
      [
        [2, 2.4],
        [6, 6.8],
      ],
      [[1.99, 2.41]],
    ),
    [[6, 6.8]],
  );
  assert.deepEqual(unexpectedSilences([[2, 2.6]], [[2, 2.4]]), [[2, 2.6]]);
  assert.deepEqual(unexpectedSilences([[1.98, 2.43]], [[2, 2.4]]), []);
  assert.deepEqual(unexpectedSilences([[3, 4]], []), [[3, 4]]);
});
