import { resolve } from "node:path";
import {
  openBrowser,
  selectComposition,
  renderFrames,
  renderMedia,
} from "@remotion/renderer";
import { captureExitCode } from "./lib/capture-retry.mjs";
import { renderLogGuard } from "./lib/render-log-guard.mjs";
import {
  requestedResolution,
  resolveRenderComposition,
} from "./lib/render-resolution.mjs";
// One process/browser per editorial range. This uses the same documented API as
// native review captures, avoiding the CLI setup hang on the large school bundle.
const args = process.argv.slice(2),
  value = (flag) => {
    const i = args.indexOf(flag);
    if (i < 0 || !args[i + 1]) throw Error(`Missing ${flag}`);
    return args[i + 1];
  };
const serveUrl = resolve(value("--bundle")),
  id = value("--composition"),
  output = resolve(value("--output")),
  first = Number(value("--first")),
  last = Number(value("--last")),
  concurrency = Number(value("--concurrency")),
  gl = value("--gl"),
  sequence = args.includes("--sequence");
if (
  !Number.isInteger(first) ||
  !Number.isInteger(last) ||
  first < 0 ||
  last < first ||
  !Number.isInteger(concurrency) ||
  concurrency < 1
)
  throw Error("Invalid capture range/concurrency");
if (
  !["angle", "vulkan", "egl", "swangle", "swiftshader", "angle-egl"].includes(
    gl,
  )
)
  throw Error("Unsupported graphics backend");
let browser;
const guard = renderLogGuard(({ text }) => {
  if (
    /^(RENDER_GEOMETRY_AUDIT|OPTICAL_SURFACE_INVENTORY|ARCHITECTURAL_[A-Z_]+):/.test(
      text,
    )
  )
    console.log(text);
});
try {
  browser = await openBrowser("chrome", { chromiumOptions: { gl } });
  const inputProps = {
    ...(args.includes("--architectural-optics")
      ? { __architecturalOptics: true, __auditArchitecturalOptics: true }
      : {}),
    ...(args.includes("--audit-geometry") ? { __geometryAudit: true } : {}),
    ...(args.includes("--audit-optics") ? { __opticalAudit: true } : {}),
  };
  const dimension = (flag) => (args.includes(flag) ? value(flag) : null);
  const composition = resolveRenderComposition(
    await selectComposition({
      serveUrl,
      id,
      puppeteerInstance: browser,
      timeoutInMilliseconds: 180000,
      inputProps,
      onBrowserLog: guard.onBrowserLog,
    }),
    requestedResolution(dimension("--width"), dimension("--height")),
  );
  if (last >= composition.durationInFrames)
    throw Error("Capture exceeds composition");
  const shared = {
    serveUrl,
    composition,
    inputProps,
    onBrowserLog: guard.onBrowserLog,
    puppeteerInstance: browser,
    concurrency,
    timeoutInMilliseconds: 180000,
  };
  if (sequence)
    await renderFrames({
      ...shared,
      outputDir: output,
      imageFormat: "png",
      frames: Array.from({ length: last - first + 1 }, (_, i) => first + i),
      onFrameUpdate: (count, frame) => {
        if (count === 1 || count % 30 === 0 || count === last - first + 1)
          console.log(`Captured ${count}/${last - first + 1}, frame ${frame}`);
      },
    });
  else
    await renderMedia({
      ...shared,
      outputLocation: output,
      codec: "h264",
      crf: 18,
      muted: true,
      frameRange: [first, last],
      isProduction: false,
    });
  guard.assertClean();
} catch (error) {
  console.error(error);
  process.exitCode = captureExitCode(error);
} finally {
  await browser?.close({ silent: true }).catch(() => {});
}
