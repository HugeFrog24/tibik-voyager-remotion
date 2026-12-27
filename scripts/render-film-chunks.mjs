import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { openBrowser, selectComposition } from "@remotion/renderer";
import {
  planChunks,
  changedChunks,
  chunkSignature,
  concatEntry,
  splitChunkAtCuts,
} from "./lib/chunk-plan.mjs";
import { normalizeCapturedFrames } from "./lib/frame-sequence.mjs";
import { renderVariant, assertSeedVariant } from "./lib/render-variant.mjs";
import { retryCapture } from "./lib/capture-retry.mjs";
import {
  requestedResolution,
  resolveRenderComposition,
} from "./lib/render-resolution.mjs";
import {
  validateUhdDeliverySource,
  deriveDeliveryFrames,
  validateRetainedDeliveryFrames,
} from "./lib/uhd-delivery-frames.mjs";
import {
  schoolFilmBellEvents,
  schoolFilmShot,
  schoolFilmRenderCuts,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { SCHOOL_DRUM_HITS, SCHOOL_DRUM_SOUND } from "../src/schoolDrumBeats.ts";
import { SCHOOL_PLACEHOLDER_AUDIO } from "../src/schoolFilmAudio.ts";
import {
  SCHOOL_THEME_AUDIO,
  SCHOOL_FULL_THEME_AUDIO,
  schoolThemeMix,
} from "../src/schoolThemeAudio.ts";
import {
  schoolBellDuckExpression,
  schoolBellEndFilter,
  schoolDrumMixFilters,
} from "./lib/school-audio.mjs";
import {
  silenceIntervals,
  unexpectedSilences,
} from "./lib/silence-intervals.mjs";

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
const resolution = requestedResolution(value("--width"), value("--height"));
const gl = value("--gl") ?? "angle";
if (
  !["angle", "vulkan", "egl", "swangle", "swiftshader", "angle-egl"].includes(
    gl,
  )
)
  throw new Error("Unsupported --gl renderer");
if (!composition || !output) {
  throw new Error(
    "Usage: node scripts/render-film-chunks.mjs --composition FrogVoyagerPortraitMotionBlur --output renders/movie.mp4 [--seconds 15] [--changed 0,2|none] [--capture-frames] [--seed renders/previous.mp4] [--gl angle|vulkan] [--width 2160 --height 3840]",
  );
}
const compositions = new Set([
  "FrogVoyager",
  "FrogVoyagerPortrait",
  "FrogVoyagerMotionBlur",
  "FrogVoyagerPortraitMotionBlur",
  "HalleSchoolMovie",
  "HalleSchoolMoviePart2",
  "HalleSchoolMovieFull",
]);
if (!compositions.has(composition))
  throw new Error(`Unsupported composition: ${composition}`);
const variant = renderVariant(
  composition,
  args.includes("--architectural-optics"),
);
const destination = resolve(output);
const seedPath = seed ? resolve(seed) : null;
const captureFrames = args.includes("--capture-frames");
const uhdSourcePath = value("--from-uhd");
const retainedSourcePath = value("--retain-frames");
if (uhdSourcePath && !captureFrames)
  throw Error("--from-uhd requires --capture-frames");
if (retainedSourcePath && !uhdSourcePath)
  throw Error("--retain-frames requires --from-uhd");
const concurrency = Number(value("--concurrency") ?? 2);
if (!Number.isInteger(concurrency) || concurrency < 1)
  throw new Error("Invalid concurrency");
const cache = join(
  root,
  "renders",
  "chunks",
  composition,
  ...(resolution ? [`${resolution.width}x${resolution.height}`] : []),
  ...variant.cacheSegments,
);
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
// Bundle once per invocation using this project's CLI/config, then use its exact metadata.
const bundle = join(cache, "bundle");
run(process.execPath, [
  cli,
  "bundle",
  "src/index.ts",
  `--out-dir=${bundle}`,
  "--log=error",
]);
const browser = await openBrowser("chrome", {
  chromiumOptions: { gl },
});
let metadata;
try {
  metadata = resolveRenderComposition(
    await selectComposition({
      serveUrl: bundle,
      id: composition,
      inputProps: variant.inputProps,
      puppeteerInstance: browser,
      timeoutInMilliseconds: 180000,
    }),
    resolution,
  );
} finally {
  await browser.close({ silent: true });
}
const { width, height, fps, durationInFrames } = metadata;
const plan = planChunks({
  durationInFrames,
  fps,
  seconds: value("--seconds") === null ? undefined : Number(value("--seconds")),
});
const frameCount = plan.at(-1).last + 1,
  duration = frameCount / fps;
const changed = changedChunks(changedText, plan.length);
const retainedSource = retainedSourcePath
  ? JSON.parse(readFileSync(resolve(retainedSourcePath), "utf8"))
  : null;
if (retainedSource)
  validateRetainedDeliveryFrames(retainedSource, {
    composition,
    width,
    height,
    fps,
    frameCount,
    renderingVariant: variant.name,
  });
const uhdSource = uhdSourcePath
  ? JSON.parse(readFileSync(`${resolve(uhdSourcePath)}.json`, "utf8"))
  : null;
if (uhdSource)
  validateUhdDeliverySource(
    uhdSource,
    {
      composition,
      width,
      height,
      fps,
      frameCount,
      renderingVariant: variant.name,
    },
    plan,
  );
const settings = {
  composition,
  width,
  height,
  fps,
  codec: "h264",
  crf: 18,
  gl,
  captureFrames,
  props: metadata.props,
  ...(variant.name !== "standard" ? { renderingVariant: variant.name } : {}),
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
      "stream=codec_name,width,height,nb_read_frames,avg_frame_rate",
      "-of",
      "json",
      file,
    ]),
  ).streams?.[0];
const valid = (file, frames) => {
  if (!existsSync(file)) return false;
  try {
    const stream = probe(file),
      [n, d] = stream.avg_frame_rate.split("/").map(Number);
    return (
      stream.codec_name === "h264" &&
      stream.width === width &&
      stream.height === height &&
      Number(stream.nb_read_frames) === frames &&
      Math.abs(n / d - fps) < 1e-8
    );
  } catch {
    return false;
  }
};
if (seedPath) {
  const meta = existsSync(`${seedPath}.json`)
    ? JSON.parse(readFileSync(`${seedPath}.json`, "utf8"))
    : undefined;
  assertSeedVariant(variant.name, meta);
}
if (seedPath && !valid(seedPath, frameCount))
  throw new Error(
    "Seed must match the requested composition size, duration and fps",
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
const report = {
  composition,
  renderingVariant: variant.name,
  width,
  height,
  fps,
  frameCount,
  duration,
  chunks: [],
};
const chunks = [];
const renderCuts = composition.startsWith("HalleSchoolMovie")
  ? schoolFilmRenderCuts(
      fps,
      composition === "HalleSchoolMovieFull"
        ? "full"
        : composition === "HalleSchoolMoviePart2"
          ? 2
          : 1,
    )
  : [];
for (const part of plan) {
  const { index, first, last, frames } = part;
  const chunk = join(cache, `shot-${String(index).padStart(2, "0")}.mp4`);
  const manifest = chunk + ".json",
    signature = chunkSignature(settings, part);
  const frameDir = join(
    cache,
    `frames-${String(index).padStart(2, "0")}-${first}-${last}`,
  );
  const passes = splitChunkAtCuts(part, renderCuts),
    sequence = captureFrames || passes.length > 1;
  chunks.push(chunk);
  let cacheMatches = false;
  let captureSource;
  try {
    const cached = JSON.parse(readFileSync(manifest, "utf8"));
    cacheMatches = cached.signature === signature;
    captureSource = cached.captureSource;
  } catch {
    /* No trusted cache manifest yet. */
  }
  const reused =
    changed !== null &&
    !changed.has(index) &&
    cacheMatches &&
    valid(chunk, frames) &&
    (!captureFrames ||
      (existsSync(frameDir) &&
        readdirSync(frameDir).filter((f) => f.endsWith(".png")).length ===
          frames));
  if (reused) console.log(`Reusing cached chunk ${index} [${first}-${last}]`);
  else {
    captureSource = undefined;
    // A failed capture must never leave an old trusted cache marker beside
    // partially overwritten native frames. Only a verified encode restores it.
    if (existsSync(manifest)) unlinkSync(manifest);
    const canSeed =
      !captureFrames &&
      changed !== null &&
      !changed.has(index) &&
      seedPath &&
      keyframes.some((time) => Math.abs(time - first / fps) < 0.001);
    if (canSeed)
      run("ffmpeg", [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-ss",
        String(first / fps),
        "-i",
        seedPath,
        "-frames:v",
        String(frames),
        "-map",
        "0:v:0",
        "-an",
        "-c:v",
        "copy",
        "-avoid_negative_ts",
        "make_zero",
        chunk,
      ]);
    if (!canSeed || !valid(chunk, frames)) {
      if (sequence) mkdirSync(frameDir, { recursive: true });
      if (uhdSource)
        captureSource = deriveDeliveryFrames({
          source: uhdSource,
          part,
          width,
          height,
          outputDir: frameDir,
          run,
          retainedSource,
        });
      else
        for (const pass of passes) {
          if (composition.startsWith("HalleSchoolMovie")) {
            const captureArgs = [
              join(root, "scripts/render-school-pass.mjs"),
              "--bundle",
              bundle,
              "--composition",
              composition,
              "--output",
              sequence ? frameDir : chunk,
              "--first",
              String(pass.first),
              "--last",
              String(pass.last),
              "--concurrency",
              String(concurrency),
              "--gl",
              gl,
              ...(resolution
                ? ["--width", String(width), "--height", String(height)]
                : []),
              ...(sequence ? ["--sequence"] : []),
              ...variant.captureFlags,
            ];
            retryCapture(
              () => {
                console.log(process.execPath, captureArgs.join(" "));
                return spawnSync(process.execPath, captureArgs, {
                  cwd: root,
                  stdio: "inherit",
                }).status;
              },
              (attempt) =>
                console.log(
                  `Transient headless capture failure; fresh process attempt ${attempt}/3.`,
                ),
            );
          } else {
            run(process.execPath, [
              cli,
              "render",
              bundle,
              composition,
              sequence ? frameDir : chunk,
              `--frames=${pass.first}-${pass.last}`,
              ...(sequence
                ? ["--sequence", "--image-format=png"]
                : ["--codec=h264", "--crf=18"]),
              `--gl=${gl}`,
              ...(resolution ? [`--width=${width}`, `--height=${height}`] : []),
              "--muted",
              `--concurrency=${concurrency}`,
              "--timeout=120000",
              "--is-production=false",
            ]);
          }
          if (sequence)
            normalizeCapturedFrames(frameDir, pass.first, pass.last, last);
        }
      if (sequence) {
        const names = readdirSync(frameDir)
          .filter((f) => /\.png$/.test(f))
          .sort();
        if (names.length !== frames)
          throw new Error(`Incorrect captured frame count in chunk ${index}`);
        const match = names[0].match(/^(.*?)(\d+)\.png$/);
        if (!match || Number(match[2]) !== first)
          throw new Error("Unexpected frame sequence naming");
        run("ffmpeg", [
          "-hide_banner",
          "-loglevel",
          "error",
          "-y",
          "-framerate",
          String(fps),
          "-start_number",
          String(first),
          "-i",
          join(frameDir, `${match[1]}%0${match[2].length}d.png`),
          "-frames:v",
          String(frames),
          "-an",
          "-c:v",
          "libx264",
          "-crf",
          "18",
          "-pix_fmt",
          "yuv420p",
          "-r",
          String(fps),
          chunk,
        ]);
      }
    }
    if (!valid(chunk, frames))
      throw new Error(`Chunk ${index} is not exactly ${frames} frames`);
    writeFileSync(
      manifest,
      JSON.stringify(
        {
          signature,
          ...part,
          settings,
          renderPassPlan: passes,
          ...(captureSource ? { captureSource } : {}),
        },
        null,
        2,
      ),
    );
  }
  report.chunks.push({
    ...part,
    reused,
    file: chunk,
    renderPassPlan: passes,
    ...(captureFrames ? { frameDir } : {}),
    ...(captureSource ? { captureSource } : {}),
  });
}
const list = join(cache, "concat.txt");
writeFileSync(list, chunks.map(concatEntry).join("\n") + "\n");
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
if (!valid(video, frameCount))
  throw new Error("Incorrect stitched video frame count");

// Voyager's gap fix: never concatenate independently encoded audio chunks.
// Mux one continuous source after joining muted video, with only outer fades.
const school =
  composition === "HalleSchoolMovie" ||
  composition === "HalleSchoolMoviePart2" ||
  composition === "HalleSchoolMovieFull";
const schoolPart = composition === "HalleSchoolMoviePart2" ? 2 : 1;
const themeOnly = school && SCHOOL_THEME_AUDIO.enabled;
const sourceStart = 0;
const a = themeOnly
  ? {
      ...(composition === "HalleSchoolMovieFull"
        ? SCHOOL_FULL_THEME_AUDIO
        : schoolThemeMix(schoolPart)),
      mode: "theme-only",
    }
  : school
    ? {
        ...SCHOOL_PLACEHOLDER_AUDIO,
        file:
          schoolPart === 2
            ? SCHOOL_PLACEHOLDER_AUDIO.afternoonFile
            : SCHOOL_PLACEHOLDER_AUDIO.file,
      }
    : { file: "audio/theme.mp3", gain: 0.65, fadeIn: 1.5, fadeOut: 2.5 };
const audio = join(root, "public", a.file);
const audioDuration = Number(
  outputOf("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    audio,
  ]),
);
if (audioDuration + 1 / fps < sourceStart + duration)
  throw new Error(
    "Continuous soundtrack is shorter than this export; extend it before exporting.",
  );
const bells =
  school && !themeOnly ? schoolFilmBellEvents(fps, frameCount, schoolPart) : [];
const drumHits =
  school && !themeOnly && schoolPart === 2
    ? SCHOOL_DRUM_HITS.map((t) => t + schoolFilmShot("drum").at).filter(
        (t) => t < duration,
      )
    : [];
const bellFile = join(
  root,
  "public/neighborhood/halle-oebisfelder/school-bell.wav",
);
const duck = bells.length
  ? `,aeval='val(ch)*${schoolBellDuckExpression(bells.map((e) => e.frame / fps))}':c=same`
  : "";
const fades = `${a.fadeIn ? `,afade=t=in:st=0:d=${a.fadeIn}` : ""}${a.fadeOut ? `,afade=t=out:st=${duration - a.fadeOut}:d=${a.fadeOut}` : ""}`;
const ambienceFilter = `atrim=start=${sourceStart}:duration=${duration},asetpts=PTS-STARTPTS,volume=${a.gain}${fades}${duck}`;
const audioFilters = [
  `[1:a]${ambienceFilter}[amb]`,
  ...bells.map((bell, i) => {
    const at = bell.frame / fps;
    return `[${i + 2}:a]asetpts=PTS-STARTPTS${schoolBellEndFilter(at, duration)},adelay=${Math.round(at * 1000)}:all=1[bell${i}]`;
  }),
  ...schoolDrumMixFilters(drumHits, duration, bells.length + 2),
];
audioFilters.push(
  `[amb]${bells.map((_, i) => `[bell${i}]`).join("")}${drumHits.map((_, i) => `[drum${i}]`).join("")}amix=inputs=${bells.length + drumHits.length + 1}:normalize=0:duration=first:dropout_transition=0[out]`,
);
run("ffmpeg", [
  "-hide_banner",
  "-loglevel",
  "error",
  "-y",
  "-i",
  video,
  "-i",
  audio,
  ...bells.flatMap(() => ["-i", bellFile]),
  ...drumHits.flatMap(() => [
    "-i",
    join(root, "public", SCHOOL_DRUM_SOUND.file),
  ]),
  "-map",
  "0:v:0",
  "-map",
  bells.length || drumHits.length ? "[out]" : "1:a:0",
  "-c:v",
  "copy",
  "-c:a",
  "aac",
  "-b:a",
  "320k",
  ...(bells.length || drumHits.length
    ? ["-filter_complex", audioFilters.join(";")]
    : ["-af", ambienceFilter]),
  "-t",
  String(duration),
  "-movflags",
  "+faststart",
  destination,
]);
report.audio = {
  ...a,
  bells: bells.map(({ frame, time }) => ({ frame, time })),
  drumHits,
  ...(themeOnly
    ? {
        mutedSources: [
          SCHOOL_PLACEHOLDER_AUDIO.file,
          SCHOOL_PLACEHOLDER_AUDIO.afternoonFile,
          "neighborhood/halle-oebisfelder/school-bell.wav",
          SCHOOL_DRUM_SOUND.file,
        ],
      }
    : {}),
};
if (!valid(destination, frameCount))
  throw new Error("Incorrect final movie frame count");
const silenceCheck = spawnSync(
  "ffmpeg",
  [
    "-hide_banner",
    "-loglevel",
    "info",
    "-i",
    destination,
    "-af",
    `silencedetect=noise=${school ? -50 : -40}dB:d=0.08`,
    "-vn",
    "-f",
    "null",
    "-",
  ],
  { cwd: root, encoding: "utf8" },
);
if (silenceCheck.status !== 0)
  throw new Error(`Could not check soundtrack: ${silenceCheck.stderr}`);
const actualInteriorSilences = silenceIntervals(silenceCheck.stderr).filter(
  ([start, end]) => start > a.fadeIn && end < duration - a.fadeOut,
);
const sourceSilenceCheck = themeOnly
  ? spawnSync(
      "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "info",
        "-i",
        audio,
        "-af",
        `${ambienceFilter},silencedetect=noise=-50dB:d=0.08`,
        "-t",
        String(duration),
        "-vn",
        "-f",
        "null",
        "-",
      ],
      { cwd: root, encoding: "utf8" },
    )
  : null;
if (sourceSilenceCheck && sourceSilenceCheck.status !== 0)
  throw new Error("Could not check the supplied music's reference rests");
report.audioSourceRests = sourceSilenceCheck
  ? silenceIntervals(sourceSilenceCheck.stderr)
  : [];
report.audioGaps = unexpectedSilences(
  actualInteriorSilences,
  report.audioSourceRests,
);
writeFileSync(destination + ".json", JSON.stringify(report, null, 2));
if (report.audioGaps.length)
  throw new Error(
    `Soundtrack has silent gaps: ${JSON.stringify(report.audioGaps)}`,
  );
console.log(`Completed ${destination}`);
