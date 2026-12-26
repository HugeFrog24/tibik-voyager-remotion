/** Reproducible edits of the user's supplied recording; no generated music.
 * Requires FFmpeg with afir. Prepared WAVs are committed for ordinary clones. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import {
  SCHOOL_THEME_AUDIO,
  schoolThemeMix,
} from "../src/schoolThemeAudio.ts";

const root = resolve(import.meta.dirname, ".."),
  scratch = join(root, "outputs", "school-theme-build"),
  source = join(root, "public", SCHOOL_THEME_AUDIO.file),
  sourceHash = createHash("sha256").update(readFileSync(source)).digest("hex");
if (
  sourceHash !==
  "40d8f57839367cd0574778dd2174433cfbe2bb473af7340240bbf624dcab860a"
)
  throw new Error(
    "The music source changed; review its phrase markers before rebuilding.",
  );
mkdirSync(scratch, { recursive: true });
const run = (args) => {
  const result = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-loglevel", "error", "-y", ...args],
    { cwd: root, encoding: "utf8" },
  );
  if (result.status !== 0)
    throw new Error(result.stderr || "FFmpeg audio edit failed");
};
const rate = 48000;
const impulse = (part, seconds) => {
  const count = Math.ceil(seconds * rate),
    channels = 2,
    values = new Float32Array(count * channels);
  let seed = 0x5ca10000 + part;
  const noise = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 2147483648 - 1;
  };
  for (let ch = 0; ch < channels; ch++) {
    let low = 0,
      energy = 0;
    for (let i = 0; i < count; i++) {
      const t = i / rate;
      low += 0.32 * (noise() - low);
      const onset = Math.min(1, Math.max(0, (t - 0.022) / 0.025));
      const value = low * onset * Math.exp((-Math.log(1000) * t) / seconds);
      values[i * channels + ch] = value;
      energy += value * value;
    }
    const gain = 0.65 / Math.sqrt(energy);
    for (let i = 0; i < count; i++) values[i * channels + ch] *= gain;
    // Early reflections precede the dense, damped diffuse release. None is a
    // separate whoosh/impact/music source, or a full-excerpt crossfade.
    for (const [ms, amplitude] of [
      [23, 0.14],
      [37, -0.11],
      [53, 0.09],
      [71, -0.06],
    ])
      values[Math.round(((ms + ch * 2.7) * rate) / 1000) * channels + ch] +=
        amplitude;
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + values.byteLength, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(3, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * channels * 4, 28);
  header.writeUInt16LE(channels * 4, 32);
  header.writeUInt16LE(32, 34);
  header.write("data", 36);
  header.writeUInt32LE(values.byteLength, 40);
  const file = join(scratch, `release-ir-${part}.wav`);
  const data = Buffer.alloc(values.byteLength);
  values.forEach((value, i) => data.writeFloatLE(value, i * 4));
  writeFileSync(file, Buffer.concat([header, data]));
  return file;
};
const reports = [];
for (const part of [1, 2]) {
  const cue = schoolThemeMix(part).cue,
    duration = cue.sourceOut - cue.sourceIn,
    release = cue.seconds - duration,
    sendAt = duration - cue.sendSeconds,
    ir = impulse(part, cue.rt60),
    output = join(root, "public", cue.file);
  if (release <= 0 || cue.sendSeconds <= 0)
    throw new Error("No time reserved for the release");
  mkdirSync(dirname(output), { recursive: true });
  const filter = [
    `[0:a]atrim=start=${cue.sourceIn}:end=${cue.sourceOut},asetpts=PTS-STARTPTS,aresample=${rate},volume=${SCHOOL_THEME_AUDIO.gain},asplit=2[direct][send]`,
    `[direct]afade=t=in:st=0:d=0.012,afade=t=out:st=${duration - 0.025}:d=0.025,apad=whole_dur=${cue.seconds}[dry]`,
    `[send]atrim=start=${sendAt},asetpts=PTS-STARTPTS,afade=t=in:d=0.035,highpass=f=180,lowpass=f=6500,volume=0.48,apad=pad_dur=${cue.rt60 + 0.2}[excite]`,
    `[excite][1:a]afir=dry=1:wet=1:irnorm=-1:irgain=1:precision=double,atrim=duration=${cue.sendSeconds + release},afade=t=out:st=${cue.sendSeconds + release - 0.06}:d=0.06,adelay=${Math.round(sendAt * rate)}S:all=1[wet]`,
    `[dry][wet]amix=inputs=2:normalize=0:duration=first:dropout_transition=0,atrim=duration=${cue.seconds},asetpts=PTS-STARTPTS[out]`,
  ].join(";");
  run([
    "-i",
    source,
    "-i",
    ir,
    "-filter_complex",
    filter,
    "-map",
    "[out]",
    "-ar",
    String(rate),
    "-ac",
    "2",
    "-c:a",
    "pcm_s16le",
    "-map_metadata",
    "-1",
    output,
  ]);
  reports.push({
    part,
    ...cue,
    releaseSeconds: release,
    gainBakedIn: SCHOOL_THEME_AUDIO.gain,
    sourceSha256: sourceHash,
    sha256: createHash("sha256").update(readFileSync(output)).digest("hex"),
    filter,
  });
  console.log(
    `Prepared Part ${part}: source ${cue.sourceIn}–${cue.sourceOut}s, ${release.toFixed(2)}s release`,
  );
}
writeFileSync(
  join(root, "public", "audio", "school-theme-edits.json"),
  JSON.stringify(
    { source: SCHOOL_THEME_AUDIO.file, sampleRate: rate, edits: reports },
    null,
    2,
  ) + "\n",
);
