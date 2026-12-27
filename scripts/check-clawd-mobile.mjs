import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import {
  openBrowser,
  selectComposition,
  renderFrames,
} from "@remotion/renderer";
import { renderLogGuard } from "./lib/render-log-guard.mjs";

const args = process.argv.slice(2),
  i = args.indexOf("--output"),
  out = resolve(i < 0 ? "outputs/clawd-mobile-proof" : args[i + 1]),
  serveUrl = resolve(out, "bundle");
mkdirSync(out, { recursive: true });
const bundle = spawnSync(
  process.execPath,
  [
    "node_modules/@remotion/cli/remotion-cli.js",
    "bundle",
    "tests/fixtures/ClawdMobileScene.tsx",
    `--out-dir=${serveUrl}`,
  ],
  { stdio: "inherit", windowsHide: true },
);
if (bundle.status !== 0) throw Error("Mobile proof bundle failed");
const browser = await openBrowser("chrome", {
  chromiumOptions: { gl: "angle" },
});
const clearance = [];
try {
  for (const id of ["ClawdGymMobile", "ClawdDrumMobile"])
    for (const control of [true, false]) {
      const inputProps = { control },
        guard = renderLogGuard(({ text }) => {
          if (text.startsWith("CLAWD_MOBILE_CLEARANCE:"))
            clearance.push({
              id,
              ...JSON.parse(text.slice(text.indexOf(":") + 1)),
            });
        });
      const composition = await selectComposition({
        serveUrl,
        id,
        inputProps,
        puppeteerInstance: browser,
      });
      await renderFrames({
        serveUrl,
        composition,
        inputProps,
        puppeteerInstance: browser,
        concurrency: 1,
        frames: [7, 15, 17, 27, 28],
        outputDir: resolve(out, id, control ? "control" : "elastic"),
        imageFormat: "png",
        onBrowserLog: guard.onBrowserLog,
      });
      guard.assertClean();
      console.log(id, control ? "control" : "elastic", "captured");
    }
} finally {
  await browser.close({ silent: true });
}
writeFileSync(
  resolve(out, "clearance.json"),
  JSON.stringify(clearance, null, 2),
);
const proof = spawnSync("python", ["scripts/check-clawd-mobile.py", out], {
  stdio: "inherit",
  windowsHide: true,
});
if (proof.status !== 0)
  throw Error("Clawd deformation is not demonstrably readable at mobile size");
