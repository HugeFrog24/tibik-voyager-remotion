import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  NORTH_BACKGROUND_REGION,
  northBackgroundLayout,
} from "../src/neighborhood/northBackgroundLayout.ts";

const root = resolve(import.meta.dirname, ".."),
  out = join(root, "outputs/northern-strip-audit");
mkdirSync(out, { recursive: true });
const sceneBytes = readFileSync(
    join(root, "public/neighborhood/halle-oebisfelder/scene.json"),
  ),
  imageBytes = readFileSync(
    join(root, "public/neighborhood/halle-oebisfelder/orthophoto.jpg"),
  ),
  data = JSON.parse(sceneBytes),
  layout = northBackgroundLayout(data),
  formal = layout.paths.find((p) => p.id === "north-south-footpath").polygon,
  decoded = spawnSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      join(root, "public/neighborhood/halle-oebisfelder/orthophoto.jpg"),
      "-pix_fmt",
      "rgb24",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { maxBuffer: 25_000_000 },
  );
assert.equal(decoded.status, 0, decoded.stderr?.toString());
assert.equal(decoded.stdout.length, 2500 * 2500 * 3);
const sourcePreservation = ["scene.json", "orthophoto.jpg"].map((name) => {
  const file = `public/neighborhood/halle-oebisfelder/${name}`;
  const previous = spawnSync("git", ["show", `3b3ebf4:${file}`], {
    cwd: root, maxBuffer: 25_000_000,
  });
  assert.equal(previous.status, 0, `Cannot verify prior source ${name}`);
  const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
  const before = hash(previous.stdout), after = hash(readFileSync(join(root, file)));
  assert.equal(before, after, `Original ${name} changed`);
  return { file, baseline: "3b3ebf4", sha256: after, byteIdentical: true };
});
const pixel = ([x, z]) => [(x + 250) * 5, (z + 250) * 5];
const median = (a) => [...a].sort((a, b) => a - b)[Math.floor(a.length / 2)];
const pathEdges = (z, shiftX = 0) => {
  const crossings = [];
  formal.forEach((a, i) => {
    const b = formal[(i + 1) % formal.length];
    if (a[1] > z !== b[1] > z)
      crossings.push(
        a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + shiftX,
      );
  });
  return crossings.sort((a, b) => a - b);
};
// Separate unoccluded image rows, not the model's training vertices. Fixed image
// search bounds and intensity edges do not follow a moved model. Tree shadows
// are intentionally excluded: a dark canopy edge is not a measured paving edge.
const imageChecks = [-145.6, -144.4, -142.8, -140.8].map((z) => {
  const row = Math.round(pixel([0, z])[1]);
  const luma = (u) => {
    let sum = 0;
    for (let d = -1; d <= 1; d++) {
      const i = ((row + d) * 2500 + u) * 3;
      sum +=
        (decoded.stdout[i] + decoded.stdout[i + 1] + decoded.stdout[i + 2]) / 3;
    }
    return sum / 3;
  };
  const values = Array.from({ length: 30 }, (_, i) => luma(1958 + i)),
    background = median([...values.slice(0, 6), ...values.slice(24)]),
    plateau = median([...values].sort((a, b) => b - a).slice(0, 5)),
    threshold = (background + plateau) / 2,
    crossings = [];
  for (let i = 0; i < values.length - 1; i++)
    if (values[i] > threshold !== values[i + 1] > threshold)
      crossings.push(
        1958 + i + (threshold - values[i]) / (values[i + 1] - values[i]),
      );
  assert.equal(
    crossings.length,
    2,
    `Ambiguous image edge at ${z}; inspect source, do not call it aligned`,
  );
  const sourceX = crossings.map((u) => u / 5 - 250),
    modelX = pathEdges(z);
  return {
    z,
    row,
    threshold,
    contrast: plateau - background,
    sourcePixels: crossings.map((u) => [u, row]),
    sourceX,
    modelX,
    edgeErrorsMeters: modelX.map((x, i) => Math.abs(x - sourceX[i])),
    shiftedOneMetreErrors: pathEdges(z, 1).map((x, i) =>
      Math.abs(x - sourceX[i]),
    ),
  };
});
const maxError = Math.max(...imageChecks.flatMap((p) => p.edgeErrorsMeters)),
  positiveError = Math.max(
    ...imageChecks.flatMap((p) => p.shiftedOneMetreErrors),
  );
const points = (polygon) =>
    polygon
      .map(pixel)
      .map((p) => p.join(","))
      .join(" "),
  pathMarks = layout.surfaces
    .map(
      (p) =>
        `<polygon points="${points(p.polygon)}" stroke="${p.kind === "paved" ? "#00e9ff" : "#ffab40"}" fill="${p.kind === "paved" ? "#00e9ff10" : "#ffab4010"}"/>`,
    )
    .join(""),
  grassMarks = layout.lawns
    .map(
      (p) =>
        `<polygon points="${points(p)}" stroke="#8aef75" fill="#8aef7506"/>`,
    )
    .join(""),
  checkMarks = imageChecks
    .flatMap((c) =>
      c.sourcePixels.map(
        ([u, v]) =>
          `<path d="M${u - 2},${v}h4 M${u},${v - 2}v4" stroke="#ff397c"/>`,
      ),
    )
    .join(""),
  pane = (x, marks) =>
    `<svg x="${x}" y="62" width="650" height="940" viewBox="1920 475 210 300"><image width="2500" height="2500" href="data:image/jpeg;base64,${imageBytes.toString("base64")}"/><g stroke-width=".6">${marks}</g></svg>`;
writeFileSync(
  join(out, "alignment.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" width="1320" height="1040"><rect width="1320" height="1040" fill="#192127"/><g fill="white" font-family="sans-serif" font-size="17"><text x="12" y="24">Northern background | official DOP20, north up | left source, right actual model footprints</text><text x="12" y="48">Cyan: gray paving | orange: worn soil | green: lawn | pink: independent image edge profiles</text></g>${pane(0, checkMarks)}${pane(665, grassMarks + pathMarks + checkMarks)}<text x="12" y="1024" fill="white" font-family="sans-serif" font-size="15">Image interpretation, not survey accuracy. Hidden southern path edges are estimates; maximum clear-edge discrepancy ${maxError.toFixed(3)}m.</text></svg>`,
);
const report = {
  sourcePreservation,
  crs: data.crs,
  center: data.center,
  transform: "X=E-centerE; Z=centerN-N; u=(X+250)*5; v=(Z+250)*5",
  resolutionMetresPerPixel: 0.2,
  sourceSha256: createHash("sha256").update(imageBytes).digest("hex"),
  sceneSha256: createHash("sha256").update(sceneBytes).digest("hex"),
  region: NORTH_BACKGROUND_REGION,
  layout,
  imageChecks,
  maximumIndependentEdgeErrorMeters: maxError,
  imageInterpretationToleranceMetres: 0.45,
  positiveControl: {
    shiftedEastMetres: 1,
    maximumEdgeErrorMetres: positiveError,
    rejected: positiveError > 0.45,
  },
  limitations: [
    "Four clear cross-sections verify the northern formal path. They do not measure canopy-hidden southern edges.",
    "The worn shortcut is an aerial interpretation with variable width; it is soil, not a second concrete drive.",
    "July2022 official Street View approach panos awEDZlK8_ZkxG7RiZDUIRA and CaBijsUINDmDcBHf5QI2oQ corroborate parking paving, grass and dense planting. Trees obscure the interior path.",
    "The initial May2023 contributed sphere was consulted for context only, not treated as a measured camera station. Google pixels are not embedded.",
  ],
};
writeFileSync(join(out, "proof.json"), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      maximumIndependentEdgeErrorMeters: maxError,
      shiftedControlErrorMetres: positiveError,
      crossSections: imageChecks,
    },
    null,
    2,
  ),
);
assert.ok(maxError < 0.45, "Image alignment failed; inspect overlay");
assert.ok(
  report.positiveControl.rejected,
  "Alignment test failed to detect a displaced model",
);
