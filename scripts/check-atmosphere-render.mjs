import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openBrowser, renderFrames, renderStill, selectComposition } from "@remotion/renderer";

// Run after npm run build. Uses Remotion's own bundled browser and public rendering API.
const root = fileURLToPath(new URL("../", import.meta.url));
const serveUrl = path.join(root, "build"), outputDir = path.join(root, "out/atmosphere/verification");
await mkdir(outputDir, { recursive: true });
const browser = await openBrowser("chrome");
const frames = [172, 394, 617], sequence = new Map(), report = [];
const digest = buffer => createHash("sha256").update(buffer).digest("hex");
try {
  const composition = await selectComposition({ serveUrl, id: "HalleSchoolSunDay", puppeteerInstance: browser });
  await renderFrames({ serveUrl, composition, inputProps: {}, frames, concurrency: 1,
    puppeteerInstance: browser, outputDir: null, imageFormat: "png", scale: 0.375, timeoutInMilliseconds: 120000,
    onStart: () => {}, onFrameUpdate: (_, frame) => console.log(`Sequence frame ${frame}`),
    onFrameBuffer: (buffer, frame) => { sequence.set(frame, digest(buffer)); } });
  // Reverse order of fresh-page requests, comparing with the earlier same-page sequence.
  for (const frame of [...frames].reverse()) {
    const result = await renderStill({ serveUrl, composition, frame, puppeteerInstance: browser,
      output: path.join(outputDir, `fresh-${frame}.png`), imageFormat: "png", scale: 0.375, timeoutInMilliseconds: 120000 });
    // A filename output returns no buffer; read back the exact saved PNG.
    const hash = digest(result.buffer ?? await readFile(path.join(outputDir, `fresh-${frame}.png`)));
    report.push({ frame, sequenceSHA256: sequence.get(frame), freshSHA256: hash, identical: hash === sequence.get(frame) });
    console.log(`Fresh frame ${frame}: ${hash === sequence.get(frame) ? "identical" : "DIFFERENT"}`);
  }
  await writeFile(path.join(outputDir, "report.json"), JSON.stringify({ renderer: "Remotion bundled Chromium / WebGL", frames: report }, null, 2));
  assert.ok(report.every(r => r.identical), "Fresh and sequential frames must be identical on this render backend.");
} finally { await browser.close({ silent: true }); }
