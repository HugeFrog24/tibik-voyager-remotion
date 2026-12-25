import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  openBrowser,
  renderStill,
  selectComposition,
} from "@remotion/renderer";

const root = path.resolve(import.meta.dirname, "..");
const serveUrl = path.resolve(process.argv[2] ?? "build");
const out = path.join(root, "outputs/school-render-review/fresh");
await mkdir(out, { recursive: true });
const browser = await openBrowser("chrome", {
  chromiumOptions: { gl: "angle" },
});
const digest = (buffer) => createHash("sha256").update(buffer).digest("hex");
const results = [];
try {
  const composition = await selectComposition({
    serveUrl,
    id: "HalleSchoolMovie",
    puppeteerInstance: browser,
  });
  // Reverse / discontinuous seeks use fresh pages and the latest bundle, including
  // cut and chunk-boundary frames, versus captured sequential export frames.
  for (const frame of process.argv.includes("--latest")
    ? [449, 0]
    : [180, 179, 0, 449, 360, 359]) {
    const part =
      frame < 180 ? "00-0-179" : frame < 360 ? "01-180-359" : "02-360-449";
    const source = path.join(
      root,
      `renders/chunks/HalleSchoolMovie/frames-${part}/element-${String(frame).padStart(3, "0")}.png`,
    );
    const output = path.join(out, `fresh-${frame}.png`);
    await renderStill({
      serveUrl,
      composition,
      frame,
      puppeteerInstance: browser,
      output,
      imageFormat: "png",
      timeoutInMilliseconds: 120000,
    });
    const [a, b] = await Promise.all([readFile(source), readFile(output)]);
    const result = {
      frame,
      sourceSHA256: digest(a),
      freshSHA256: digest(b),
      identical: digest(a) === digest(b),
    };
    results.push(result);
    console.log(
      `Fresh frame ${frame}: ${result.identical ? "identical" : "DIFFERENT"}`,
    );
  }
  await writeFile(
    path.join(
      out,
      process.argv.includes("--latest")
        ? "determinism-latest.json"
        : "determinism.json",
    ),
    JSON.stringify(results, null, 2),
  );
  // Dedicated classroom detail views use the exact first-lesson civil time.
  for (const id of ["HalleClassroomWest", "HalleClassroomWashbasin"]) {
    const inputProps = {
      movieClock: { start: "2026-05-13T07:30:00+02:00", timeScale: 1 },
    };
    const comp = await selectComposition({
      serveUrl,
      id,
      inputProps,
      puppeteerInstance: browser,
    });
    await renderStill({
      serveUrl,
      composition: comp,
      inputProps,
      frame: 0,
      puppeteerInstance: browser,
      output: path.join(out, `${id}-0730.png`),
      imageFormat: "png",
      timeoutInMilliseconds: 120000,
    });
  }
  assert.ok(
    results.every((r) => r.identical),
    "Fresh and chunk-rendered PNGs differ; inspect before publishing",
  );
} finally {
  await browser.close({ silent: true });
}
