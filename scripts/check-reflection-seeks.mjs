import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import {
  openBrowser,
  renderFrames,
  selectComposition,
} from "@remotion/renderer";
import { schoolFilmShot } from "../src/neighborhood/schoolFilmSchedule.ts";
import { captureExitCode, retryCapture } from "./lib/capture-retry.mjs";
import { renderLogGuard } from "./lib/render-log-guard.mjs";
import {
  requestedResolution,
  resolveRenderComposition,
} from "./lib/render-resolution.mjs";

// Opt-in GPU regression: the same entrance frames must survive a substantially
// different seek history. A unit mock cannot detect stale cubemap depth.
const args = process.argv.slice(2);
const inputProps = args.includes("--architectural-optics")
  ? {
      __architecturalOptics: true,
      ...(args.includes("--audit-atlas")
        ? { __auditArchitecturalOptics: true, __auditAtlasHashes: true }
        : {}),
      ...(args.includes("--sun-only") ? { __architecturalSunOnly: true } : {}),
    }
  : {};
const value = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i < 0 ? fallback : args[i + 1];
};
const gl = value("--gl", "angle"),
  resolution = requestedResolution(
    value("--width", null),
    value("--height", null),
  ),
  out = resolve(value("--output", "outputs/school-reflection-seek")),
  worker = value("--worker", null),
  suppliedBundle = value(
    "--bundle",
    args[0] && !args[0].startsWith("--") ? args[0] : null,
  ),
  arrival = schoolFilmShot("arrival"),
  end = Math.round((arrival.at + arrival.seconds) * 30) - 1,
  first = end - 29,
  start = Math.round(arrival.at * 30),
  plans = {
    continuous: args.includes("--quick")
      ? [first, end]
      : Array.from({ length: 30 }, (_, i) => first + i),
    sparse: [start, start + 30, start + 150, first - 1, first, end],
  };
if (!["angle", "vulkan"].includes(gl)) throw Error("Use angle or vulkan");
mkdirSync(out, { recursive: true });
const serveUrl = suppliedBundle
  ? resolve(suppliedBundle)
  : resolve(out, "bundle");
if (!suppliedBundle) {
  const bundled = spawnSync(
    process.execPath,
    [
      resolve("node_modules/@remotion/cli/remotion-cli.js"),
      "bundle",
      "src/index.ts",
      `--out-dir=${serveUrl}`,
    ],
    { stdio: "inherit", windowsHide: true },
  );
  if (bundled.status !== 0) throw Error("Reflection regression bundle failed");
}
if (worker) {
  if (!Object.hasOwn(plans, worker)) throw Error("Unknown reflection plan");
  const guard = renderLogGuard(({ text }) => {
    if (text.startsWith("ARCHITECTURAL_")) console.log(text);
  });
  let browser;
  try {
    browser = await openBrowser("chrome", { chromiumOptions: { gl } });
    const composition = resolveRenderComposition(
      await selectComposition({
        serveUrl,
        id: "HalleSchoolMovieFull",
        inputProps,
        puppeteerInstance: browser,
        timeoutInMilliseconds: 180000,
        onBrowserLog: guard.onBrowserLog,
      }),
      resolution,
    );
    if (composition.fps !== 30 || composition.durationInFrames <= end)
      throw Error("Unexpected school timeline");
    await renderFrames({
      serveUrl,
      composition,
      inputProps,
      puppeteerInstance: browser,
      frames: plans[worker],
      outputDir: resolve(out, worker),
      imageFormat: "png",
      concurrency: 1,
      timeoutInMilliseconds: 180000,
      onBrowserLog: guard.onBrowserLog,
      onFrameUpdate: (count, frame) => {
        if (count === 1 || count === plans[worker].length)
          console.log(worker, count, frame);
      },
    });
    guard.assertClean();
  } catch (error) {
    console.error(error);
    process.exitCode = captureExitCode(error);
  } finally {
    await browser?.close({ silent: true }).catch(() => {});
  }
} else {
  for (const mode of Object.keys(plans))
    retryCapture(
      () =>
        spawnSync(
          process.execPath,
          [
            process.argv[1],
            ...(args.includes("--architectural-optics")
              ? ["--architectural-optics"]
              : []),
            ...(args.includes("--sun-only") ? ["--sun-only"] : []),
            ...(args.includes("--quick") ? ["--quick"] : []),
            ...(args.includes("--audit-atlas") ? ["--audit-atlas"] : []),
            "--worker",
            mode,
            "--bundle",
            serveUrl,
            "--output",
            out,
            "--gl",
            gl,
            ...(resolution
              ? [
                  "--width",
                  String(resolution.width),
                  "--height",
                  String(resolution.height),
                ]
              : []),
          ],
          { stdio: "inherit", windowsHide: true },
        ).status,
      (attempt) => console.log(`Fresh reflection capture retry ${attempt}/3`),
    );
  const hash = (mode, frame) => {
    const dir = resolve(out, mode),
      file = readdirSync(dir).find(
        (p) =>
          p.endsWith(".png") &&
          Number(p.slice(0, -4).split("-").at(-1)) === frame,
      );
    if (!file) throw Error(`Missing ${mode} frame ${frame}`);
    return createHash("sha256")
      .update(readFileSync(resolve(dir, file)))
      .digest("hex");
  };
  const frames = [first, end].map((frame) => ({
    frame,
    continuous: hash("continuous", frame),
    sparse: hash("sparse", frame),
  }));
  const passed = frames.every((r) => r.continuous === r.sparse);
  writeFileSync(
    resolve(out, "proof.json"),
    JSON.stringify(
      {
        gl,
        resolution,
        plans,
        frames,
        passed,
        method:
          "Bundled-browser native PNG equality after continuous versus sparse frame requests; detects the arrival composer's stale reflection color/depth buffers.",
      },
      null,
      2,
    ),
  );
  console.log(JSON.stringify({ passed, frames }, null, 2));
  if (!passed) throw Error("School reflections depend on frame seek history");
}
