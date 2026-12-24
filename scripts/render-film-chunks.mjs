import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { silenceIntervals } from "./lib/silence-intervals.mjs";

const root = resolve(import.meta.dirname, "..");
const cli = join(root, "node_modules", "@remotion", "cli", "remotion-cli.js");
const args = process.argv.slice(2);
const value = (flag) => {
  const index = args.indexOf(flag);
  if (index < 0 || !args[index + 1]) return null;
  return args[index + 1];
};
const composition = value("--composition");
const output = value("--output");
const seed = value("--seed");
const changedText = value("--changed");
if (!composition || !output) {
  throw new Error(
    "Usage: node scripts/render-film-chunks.mjs --composition FrogVoyagerPortraitMotionBlur --output renders/movie.mp4 [--seed renders/previous.mp4 --changed 0|none]",
  );
}
const compositions = new Set([
  "FrogVoyager",
  "FrogVoyagerPortrait",
  "FrogVoyagerMotionBlur",
  "FrogVoyagerPortraitMotionBlur",
]);
if (!compositions.has(composition))
  throw new Error(`Unsupported composition: ${composition}`);
const changed =
  changedText === null
    ? null
    : new Set(changedText === "none" ? [] : changedText.split(",").map(Number));
if (
  changed &&
  [...changed].some(
    (index) => !Number.isInteger(index) || index < 0 || index > 9,
  )
) {
  throw new Error("--changed must be comma-separated shot indexes from 0 to 9");
}
const destination = resolve(output);
const seedPath = seed ? resolve(seed) : null;
const expected = composition.includes("Portrait") ? [1080, 1920] : [1920, 1080];
const cache = join(root, "renders", "chunks", composition);
mkdirSync(cache, { recursive: true });
mkdirSync(dirname(destination), { recursive: true });

const run = (binary, parameters) => {
  console.log(binary, parameters.join(" "));
  const result = spawnSync(binary, parameters, { cwd: root, stdio: "inherit" });
  if (result.status !== 0)
    throw new Error(`${binary} exited with ${result.status}`);
};
const outputOf = (binary, parameters) => {
  const result = spawnSync(binary, parameters, { cwd: root, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`${binary}: ${result.stderr}`);
  return result.stdout.trim();
};
const probe = (file) =>
  JSON.parse(
    outputOf("ffprobe", [
      "-v",
      "error",
      "-count_frames",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=codec_name,width,height,nb_read_frames",
      "-of",
      "json",
      file,
    ]),
  );
const valid = (file, frames) => {
  if (!existsSync(file)) return false;
  const stream = probe(file).streams?.[0];
  return (
    stream?.codec_name === "h264" &&
    stream.width === expected[0] &&
    stream.height === expected[1] &&
    Number(stream.nb_read_frames) === frames
  );
};

if (seedPath && !valid(seedPath, 1800))
  throw new Error(
    "Seed must be a complete 60-second H.264 render of this composition and size",
  );
const keyframes = seedPath
  ? outputOf("ffprobe", [
      "-v",
      "error",
      "-skip_frame",
      "nokey",
      "-select_streams",
      "v:0",
      "-show_entries",
      "frame=best_effort_timestamp_time",
      "-of",
      "csv=p=0",
      seedPath,
    ])
      .split(/\s+/)
      .map(Number)
  : [];

const chunks = [];
for (let index = 0; index < 10; index++) {
  const first = index * 180;
  const last = first + 179;
  const chunk = join(cache, `shot-${String(index).padStart(2, "0")}.mp4`);
  chunks.push(chunk);
  const needsUpdate =
    changed === null || changed.has(index) || !valid(chunk, 180);
  if (!needsUpdate) {
    console.log(`Reusing cached shot ${index}`);
    continue;
  }
  const canSeed =
    changed !== null &&
    !changed.has(index) &&
    seedPath &&
    keyframes.some((time) => Math.abs(time - index * 6) < 0.001);
  if (canSeed) {
    run("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-ss",
      String(index * 6),
      "-i",
      seedPath,
      "-frames:v",
      "180",
      "-map",
      "0:v:0",
      "-an",
      "-c:v",
      "copy",
      "-avoid_negative_ts",
      "make_zero",
      chunk,
    ]);
  }
  if (!canSeed || !valid(chunk, 180)) {
    run(process.execPath, [
      cli,
      "render",
      "src/index.ts",
      composition,
      chunk,
      `--frames=${first}-${last}`,
      "--codec=h264",
      "--crf=18",
      "--muted",
      "--concurrency=2",
      "--timeout=120000",
    ]);
  }
  if (!valid(chunk, 180))
    throw new Error(`Shot ${index} is not exactly 180 frames`);
}

const list = join(cache, "concat.txt");
writeFileSync(
  list,
  chunks.map((chunk) => `file '${chunk.replaceAll("\\", "/")}'`).join("\n") +
    "\n",
);
const video = join(cache, "video-only.mp4");
run("ffmpeg", [
  "-hide_banner",
  "-loglevel",
  "error",
  "-y",
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  list,
  "-map",
  "0:v:0",
  "-c:v",
  "copy",
  video,
]);
if (!valid(video, 1800))
  throw new Error("Stitched video is not exactly 1,800 frames");

// The only soundtrack is theme.mp3. Apply the same 65% gain and 1.5s/2.5s fades
// directly to that source. Remotion's audio-only WAV render produced intermittent
// 3-6-frame silent gaps even though its normal full-film audio did not.
const audio = join(root, "public", "audio", "theme.mp3");
run("ffmpeg", [
  "-hide_banner",
  "-loglevel",
  "error",
  "-y",
  "-i",
  video,
  "-i",
  audio,
  "-map",
  "0:v:0",
  "-map",
  "1:a:0",
  "-c:v",
  "copy",
  "-c:a",
  "aac",
  "-b:a",
  "320k",
  "-af",
  "atrim=duration=60,asetpts=PTS-STARTPTS,volume=0.65,afade=t=in:st=0:d=1.5,afade=t=out:st=57.5:d=2.5",
  "-t",
  "60",
  "-movflags",
  "+faststart",
  destination,
]);
if (!valid(destination, 1800))
  throw new Error("Final movie is not exactly 1,800 frames");
const silenceCheck = spawnSync(
  "ffmpeg",
  [
    "-hide_banner",
    "-loglevel",
    "info",
    "-i",
    destination,
    "-af",
    "silencedetect=noise=-40dB:d=0.08",
    "-vn",
    "-f",
    "null",
    "-",
  ],
  { cwd: root, encoding: "utf8" },
);
if (silenceCheck.status !== 0)
  throw new Error(`Could not check soundtrack: ${silenceCheck.stderr}`);
const midFilmGaps = silenceIntervals(silenceCheck.stderr).filter(
  ([start, end]) => start > 1.5 && end < 57.5,
);
if (midFilmGaps.length)
  throw new Error(`Soundtrack has silent gaps: ${JSON.stringify(midFilmGaps)}`);
console.log(`Completed ${destination}`);
