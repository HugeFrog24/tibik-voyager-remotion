/** GPU regression: arrival glazing must agree after a prior frame and a fresh
 * seek. One native channel level is reserved for floating-point GPU rounding. */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import {
  openBrowser,
  renderFrames,
  renderStill,
  selectComposition,
} from "@remotion/renderer";
const root = resolve(import.meta.dirname, ".."),
  serveUrl = resolve(
    root,
    process.argv[2] ?? "renders/chunks/HalleSchoolMovie/bundle",
  ),
  output = join(root, "outputs", "reflection-seek-regression"),
  sequence = join(output, "sequence"),
  frame = 359;
mkdirSync(sequence, { recursive: true });
const options = { serveUrl, timeoutInMilliseconds: 180000 };
let browser;
try {
  browser = await openBrowser("chrome", { chromiumOptions: { gl: "vulkan" } });
  const composition = await selectComposition({
    ...options,
    id: "HalleSchoolMovie",
    puppeteerInstance: browser,
  });
  await renderFrames({
    ...options,
    composition,
    puppeteerInstance: browser,
    outputDir: sequence,
    imageFormat: "png",
    frameRange: [frame - 1, frame],
    concurrency: 1,
    onFrameUpdate: () => {},
  });
} finally {
  await browser?.close({ silent: true });
}
const fresh = join(output, "fresh.png");
try {
  browser = await openBrowser("chrome", { chromiumOptions: { gl: "vulkan" } });
  const composition = await selectComposition({
    ...options,
    id: "HalleSchoolMovie",
    puppeteerInstance: browser,
  });
  await renderStill({
    ...options,
    composition,
    puppeteerInstance: browser,
    frame,
    output: fresh,
  });
} finally {
  await browser?.close({ silent: true });
}
const continued = join(
  sequence,
  readdirSync(sequence).find(
    (f) => Number(f.match(/(\d+)\.png$/)?.[1]) === frame,
  ),
);
const decode = (file) => {
  const result = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
    { maxBuffer: 32 * 1024 * 1024 },
  );
  if (result.status !== 0) throw new Error(result.stderr.toString());
  return result.stdout;
};
const a = decode(continued),
  b = decode(fresh);
if (a.length !== b.length || a.length !== 1080 * 1920 * 3)
  throw new Error("Incorrect native frame size");
let maximum = 0,
  changed = 0,
  overOne = 0;
for (let i = 0; i < a.length; i++) {
  const delta = Math.abs(a[i] - b[i]);
  maximum = Math.max(maximum, delta);
  if (delta) changed++;
  if (delta > 1) overOne++;
}
const report = {
  frame,
  continued,
  fresh,
  maximumChannelDifference: maximum,
  changedChannels: changed,
  channelsOverOneLevel: overOne,
  hash: [a, b].map((data) => createHash("sha256").update(data).digest("hex")),
  passed: overOne === 0,
};
writeFileSync(join(output, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (!report.passed)
  throw new Error("Glazing depends on preceding render frames");
