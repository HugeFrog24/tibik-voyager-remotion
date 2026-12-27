import { bundle } from "@remotion/bundler";
import {
  openBrowser,
  selectComposition,
  renderStill,
} from "@remotion/renderer";
import {
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { renderLogGuard } from "./lib/render-log-guard.mjs";
import { retryCapture, captureExitCode } from "./lib/capture-retry.mjs";
import { hashFile as hash } from "./lib/file-hash.mjs";

const root = resolve(import.meta.dirname, "..");
const out = resolve(root, "renders/school-covers");
const work = resolve(root, "outputs/school-covers");
const assets = resolve(root, "public/thumbnail-assets");
const catalog = JSON.parse(
  readFileSync(resolve(root, "presets/school-covers.json"), "utf8"),
);
mkdirSync(out, { recursive: true });
mkdirSync(work, { recursive: true });
const plates = [
  { id: "HalleSchoolCoverFrogAsset", file: "tibik.png", refresh: [] },
  {
    id: "HalleSchoolCoverFacadeAsset",
    file: "facade.png",
    refresh: ["--refresh-facade"],
  },
  {
    id: "HalleSchoolCoverFacadeAsset",
    file: "facade-collage.png",
    refresh: ["--refresh-facade", "--refresh-collage-facade"],
    props: { fieldOfView: 50, azimuth: 155 },
  },
  {
    id: "HalleSchoolCoverStageAsset",
    file: "stage.png",
    refresh: ["--refresh-stage"],
  },
  {
    id: "HalleSchoolCoverStageAsset",
    file: "stage-selected.png",
    refresh: ["--refresh-stage", "--refresh-selected-stage"],
    props: { poseSeconds: 8.2 },
  },
];
const verifyReplay = (result, render) => {
  const repeat = resolve(work, `${result.id}-repeat.png`);
  render(result.id, repeat);
  if (hash(repeat) !== result.sha256)
    throw Error(
      `Fresh ${result.id} replay differs: inspect before claiming reproducibility`,
    );
};
if (process.argv.includes("--one")) {
  const i = process.argv.indexOf("--one");
  const id = process.argv[i + 1],
    output = process.argv[i + 2];
  const inputProps = JSON.parse(process.argv[i + 3] ?? "{}");
  let browser;
  const guard = renderLogGuard();
  try {
    browser = await openBrowser("chrome", { chromiumOptions: { gl: "angle" } });
    const composition = await selectComposition({
      serveUrl: resolve(work, "bundle"),
      id,
      inputProps,
      puppeteerInstance: browser,
      onBrowserLog: guard.onBrowserLog,
      timeoutInMilliseconds: 180000,
    });
    await renderStill({
      serveUrl: resolve(work, "bundle"),
      composition,
      inputProps,
      puppeteerInstance: browser,
      output,
      imageFormat: "png",
      frame: 0,
      timeoutInMilliseconds: 180000,
      onBrowserLog: guard.onBrowserLog,
    });
    guard.assertClean();
    console.log("Saved", id, output);
  } catch (error) {
    console.error(error);
    process.exitCode = captureExitCode(error);
  } finally {
    await browser?.close({ silent: true }).catch(() => {});
  }
} else {
  const map = spawnSync(
    process.execPath,
    ["scripts/prepare-school-cover-map.mjs"],
    { cwd: root, stdio: "inherit", windowsHide: true },
  );
  if (map.status !== 0) throw Error("Map preparation failed");
  console.log("Bundling source-authored cover compositions");
  await bundle({
    entryPoint: resolve(root, "src/index.ts"),
    outDir: resolve(work, "bundle"),
  });
  const render = (id, file, inputProps = {}) =>
    retryCapture(
      () =>
        spawnSync(
          process.execPath,
          [
            "--no-opt",
            import.meta.filename,
            "--one",
            id,
            file,
            JSON.stringify(inputProps),
          ],
          { cwd: root, stdio: "inherit", windowsHide: true },
        ).status,
      (attempt) => console.log("Fresh cover capture process", attempt),
    );
  for (const plate of plates) {
    const file = resolve(assets, plate.file);
    if (
      process.argv.includes("--refresh-assets") ||
      plate.refresh.some((flag) => process.argv.includes(flag)) ||
      !existsSync(file)
    )
      render(plate.id, file, plate.props);
  }
  // bundle() snapshots public before the 3D plates exist. Install the newly
  // baked plates into that snapshot before any layout references them.
  for (const { file: name } of plates)
    copyFileSync(
      resolve(assets, name),
      resolve(work, "bundle/public/thumbnail-assets", name),
    );
  const results = [];
  for (const { id, name } of catalog.covers) {
    const file = resolve(out, `${name}-1080x1920.png`);
    render(id, file);
    results.push({
      id,
      file: `renders/school-covers/${name}-1080x1920.png`,
      sha256: hash(file),
    });
  }
  if (process.argv.includes("--verify")) {
    for (const result of results) verifyReplay(result, render);
    console.log("All seven independent fresh cover replays are byte-identical");
  }
  const inputs = [
    "src/Root.tsx",
    "package.json",
    "package-lock.json",
    "src/covers/SchoolCoverAssets.tsx",
    "src/covers/SchoolCovers.tsx",
    "src/covers/SchoolCoverHybrids.tsx",
    "src/neighborhood/northLandscapeLayout.ts",
    "src/neighborhood/CampusGroundCoverage.tsx",
    "src/neighborhood/campusCoverageData.ts",
    "src/neighborhood/campusCoverageLayout.ts",
    "src/neighborhood/groundSurfaceGeometry.ts",
    "scripts/prepare-school-cover-map.mjs",
    "scripts/render-school-covers.mjs",
    "scripts/lib/file-hash.mjs",
    "presets/school-covers.json",
    "public/thumbnail-assets/AtkinsonHyperlegible-Bold.ttf",
    ...plates.map(({ file }) => `public/thumbnail-assets/${file}`),
    "public/thumbnail-assets/campus-map.svg",
  ];
  writeFileSync(
    resolve(out, "manifest.json"),
    JSON.stringify(
      {
        width: 1080,
        height: 1920,
        frame: 0,
        frogPose: "wave",
        frogTimeSeconds: 1.8,
        stageTimeSeconds: 2.2,
        selectedStagePoseSeconds: 8.2,
        stageCamera: {
          eyeRelativeToPerformer: [0.85, 1.05, -1.85],
          targetHeight: 1.95,
          rollRadians: -0.24,
          fov: 40.5,
        },
        facadeCamera: {
          azimuth: 177,
          altitude: 10.8,
          distance: 18,
          fov: 44,
          focus: [9.03, 10.6, -27],
        },
        collageFacadeCamera: {
          azimuth: 155,
          altitude: 10.8,
          distance: 18,
          fov: 50,
          focus: [9.03, 10.6, -27],
        },
        collageTibikPlacement: { left: -58, top: 610, width: 470, height: 627 },
        hybridTibikPlacement: { left: -58, top: 610, width: 470, height: 627 },
        nodeVersion: process.version,
        remotionVersion: JSON.parse(
          readFileSync(
            resolve(root, "node_modules/remotion/package.json"),
            "utf8",
          ),
        ).version,
        renderer:
          "Remotion bundled Chromium / ANGLE; native source-authored layout",
        inputHashes: Object.fromEntries(
          inputs.map((p) => [p, hash(resolve(root, p))]),
        ),
        outputs: results,
        freshByteIdenticalReplay: process.argv.includes("--verify"),
      },
      null,
      2,
    ) + "\n",
  );
  copyFileSync(resolve(out, "manifest.json"), resolve(work, "manifest.json"));
  console.log("Cover exports and input hash manifest ready:", out);
}
