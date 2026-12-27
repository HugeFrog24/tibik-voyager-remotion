import { bundle } from "@remotion/bundler";
import {
  openBrowser,
  renderFrames,
  selectComposition,
} from "@remotion/renderer";
import {
  mkdirSync,
  writeFileSync,
  copyFileSync,
  readdirSync,
  readFileSync,
  existsSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  schoolFilmShot,
  schoolFilmRenderCuts,
} from "../src/neighborhood/schoolFilmSchedule.ts";
import { renderLogGuard } from "./lib/render-log-guard.mjs";
import { captureExitCode } from "./lib/capture-retry.mjs";

// Chromium transport failures can also arrive as uncaught CDP events. Let the
// process supervisor retry only these, preserving completed, signature-matched passes.
process.on("uncaughtException", (error) => {
  console.error(error);
  process.exit(captureExitCode(error));
});

const root = resolve(import.meta.dirname, "..");
const outputFlag = process.argv.indexOf("--output-dir");
const out = resolve(
  root,
  outputFlag < 0 ? "outputs/coverage-readback" : process.argv[outputFlag + 1],
);
const benchmark = !process.argv.includes("--render");
const steadyBenchmark = process.argv.includes("--steady");
const configurationDigest = createHash("sha256")
  .update(readFileSync(import.meta.filename))
  .update(
    readFileSync(
      join(root, "public/neighborhood/halle-oebisfelder/scene.json"),
    ),
  );
for (const asset of [
  "orthophoto.jpg",
  "mural-stitched.png",
  "textures/zebra-crossing-sign.png",
])
  configurationDigest.update(
    readFileSync(join(root, "public/neighborhood/halle-oebisfelder", asset)),
  );
const progressFile = join(
  out,
  benchmark ? "benchmark-progress.json" : "progress.json",
);
const completed =
  process.argv.includes("--resume") && existsSync(progressFile)
    ? JSON.parse(readFileSync(progressFile, "utf8"))
    : [];
const fps = 6,
  stride = 30 / fps;
const ids = [
  "establish",
  "arrival",
  "door",
  "classroom",
  "aquarium",
  "afternoon-establish",
  "aula",
  "balcony",
  "gym",
  "swing",
  "drum",
  "courtyard",
  "sports",
  "departure",
  "katharinen-corner",
];
// These isolated interior scenes never import the orthophoto or SurveyGeometry.
// Their audit/control frames are identical downscales of the normal movie.
const isolated = new Set([
  "door",
  "classroom",
  "aquarium",
  "aula",
  "balcony",
  "gym",
]);
const cuts = schoolFilmRenderCuts(30, "full");
const shots = ids.map((id, i) => ({
  id,
  first: cuts[i],
  last: Math.round(cuts[i] + schoolFilmShot(id).seconds * 30) - 1,
  sourceImagery: !isolated.has(id),
}));
mkdirSync(out, { recursive: true });
const serveUrl = await bundle({
  entryPoint: join(root, "src/index.ts"),
  outDir: join(out, "bundle"),
});
// Hash the actual render program, including every imported geometry/material
// module, rather than only the scene entry point.
const configurationHash = configurationDigest
  .update(readFileSync(join(serveUrl, "bundle.js")))
  .digest("hex");
const frameRows = [];
let captureSeconds = 0;
for (const shot of shots.filter((s) => s.sourceImagery)) {
  if (steadyBenchmark && shot.id !== "arrival") continue;
  if (
    benchmark &&
    !["arrival", "afternoon-establish", "courtyard", "departure"].includes(
      shot.id,
    )
  )
    continue;
  const allFrames = Array.from(
    { length: Math.ceil((shot.last - shot.first + 1) / stride) },
    (_, i) => shot.first + i * stride,
  );
  const frames = steadyBenchmark
    ? allFrames.slice(0, 15)
    : benchmark
      ? [
          allFrames[0],
          allFrames[Math.floor(allFrames.length / 2)],
          allFrames.at(-1),
        ]
      : allFrames;
  for (const mode of ["control", "red"]) {
    const outputDir = join(
      out,
      benchmark ? "benchmark" : "capture",
      mode,
      shot.id,
    );
    mkdirSync(outputDir, { recursive: true });
    const previous = completed.find(
      (row) =>
        row.configurationHash === configurationHash &&
        row.shot === shot.id &&
        row.mode === mode &&
        JSON.stringify(row.frames) === JSON.stringify(frames),
    );
    if (
      previous &&
      frames.every((frame) =>
        readdirSync(outputDir).some(
          (file) =>
            file.endsWith(".png") &&
            Number(file.match(/(\d+)\.png$/)?.[1]) === frame,
        ),
      )
    ) {
      frameRows.push(previous);
      captureSeconds += previous.seconds;
      console.log(`Reused completed ${shot.id}/${mode} diagnostic capture`);
      continue;
    }
    const inputProps = { __aerialCoverageAudit: mode };
    const started = Date.now();
    let frameSeconds = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      const guard = renderLogGuard();
      let browser;
      frameSeconds = [];
      try {
        browser = await openBrowser("chrome", {
          chromiumOptions: { gl: "angle" },
        });
        const selected = await selectComposition({
          serveUrl,
          id: "HalleSchoolMovieFull",
          inputProps,
          puppeteerInstance: browser,
          timeoutInMilliseconds: 180000,
          onBrowserLog: guard.onBrowserLog,
        });
        await renderFrames({
          serveUrl,
          composition: { ...selected, width: 360, height: 640 },
          inputProps,
          puppeteerInstance: browser,
          outputDir,
          imageFormat: "png",
          frames,
          concurrency: 1,
          onFrameUpdate: () => frameSeconds.push((Date.now() - started) / 1000),
          timeoutInMilliseconds: 180000,
          onBrowserLog: guard.onBrowserLog,
        });
        guard.assertClean();
        break;
      } catch (error) {
        if (captureExitCode(error) !== 75 || attempt === 2) throw error;
        console.warn(
          `Retrying discarded ${shot.id}/${mode} capture in a fresh browser`,
        );
      } finally {
        await browser?.close({ silent: true });
      }
    }
    const seconds = (Date.now() - started) / 1000;
    captureSeconds += seconds;
    frameRows.push({
      shot: shot.id,
      mode,
      frames,
      seconds,
      frameSeconds,
      configurationHash,
      outputDir: outputDir.replace(root + "\\", "").replaceAll("\\", "/"),
    });
    console.log(
      JSON.stringify({ shot: shot.id, mode, frames: frames.length, seconds }),
    );
    writeFileSync(progressFile, JSON.stringify(frameRows, null, 2));
  }
}
const imageryFrames = shots
  .filter((s) => s.sourceImagery)
  .reduce((n, s) => n + Math.ceil((s.last - s.first + 1) / stride), 0);
const steadyIntervals = frameRows.flatMap((row) =>
  row.frameSeconds.slice(1).map((t, i) => t - row.frameSeconds[i]),
);
const averageStep =
  steadyIntervals.reduce((sum, t) => sum + t, 0) / steadyIntervals.length;
const averageStartup =
  frameRows.reduce((sum, row) => sum + row.frameSeconds[0], 0) /
  frameRows.length;
const report = {
  benchmark,
  width: 360,
  height: 640,
  fps,
  stride,
  normalFps: 30,
  duration: 85.5,
  shots,
  captures: frameRows,
  captureSeconds,
  projectedMinutes:
    (averageStartup * shots.filter((s) => s.sourceImagery).length * 2 +
      averageStep * imageryFrames * 2) /
    60,
  limitations:
    "6fps sampling of the exact 30fps cameras/animation. Both diagnostic passes disable shadows and dynamic reflections; geometry, clipping, clouds and timing are retained. Red marks only the source orthophoto on terrain and context roofs. Not a complete geometry or 30fps coverage proof.",
};
writeFileSync(
  join(out, benchmark ? "benchmark.json" : "render.json"),
  JSON.stringify(report, null, 2),
);
if (!benchmark) {
  const ffmpeg = (args) => {
    const r = spawnSync(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-y", ...args],
      { cwd: root, stdio: "inherit" },
    );
    if (r.status !== 0) throw Error("Coverage ffmpeg failed");
  };
  for (const mode of ["control", "red"]) {
    const sequence = join(out, mode);
    mkdirSync(sequence, { recursive: true });
    ffmpeg([
      "-i",
      "renders/school-movie-full.mp4",
      "-vf",
      "select=not(mod(n\\,5)),scale=360:640",
      "-fps_mode",
      "vfr",
      "-start_number",
      "0",
      join(sequence, "%04d.png"),
    ]);
    for (const row of frameRows.filter((r) => r.mode === mode)) {
      const files = readdirSync(resolve(root, row.outputDir));
      for (const frame of row.frames) {
        const file = files.find(
          (f) =>
            f.endsWith(".png") && Number(f.match(/(\d+)\.png$/)?.[1]) === frame,
        );
        if (!file) throw Error(`Missing ${mode} frame ${frame}`);
        copyFileSync(
          resolve(root, row.outputDir, file),
          join(sequence, `${String(frame / stride).padStart(4, "0")}.png`),
        );
      }
    }
    ffmpeg([
      "-framerate",
      String(fps),
      "-i",
      join(sequence, "%04d.png"),
      "-an",
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      join(out, `${mode}.mp4`),
    ]);
  }
}
console.log(
  JSON.stringify({
    benchmark,
    captureSeconds,
    projectedMinutes: report.projectedMinutes,
  }),
);
