import {
  MEDI_MOBIL_IMAGE,
  mediPixel,
} from "../src/neighborhood/mediMobilAnchors.ts";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import {
  mediMobilLayout,
  MEDI_MOBIL_ID,
} from "../src/neighborhood/mediMobilLayout.ts";
import { terrainSurfaceHeight } from "../src/neighborhood/neighborhoodData.ts";
const root = resolve(import.meta.dirname, ".."),
  out = join(root, "outputs/medi-mobil-audit"),
  data = JSON.parse(
    readFileSync(
      join(root, "public/neighborhood/halle-oebisfelder/scene.json"),
    ),
  ),
  l = mediMobilLayout(data),
  r = l.registration,
  b = data.buildings.find((b) => b.id === MEDI_MOBIL_ID);
mkdirSync(out, { recursive: true });
// Measure the source image, independently of the modeled rib count. The annulus
// avoids both the dome highlight and vegetation at the roof edge.
const gray = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      join(root, "public/neighborhood/halle-oebisfelder/orthophoto.jpg"),
      "-vf",
      "format=gray",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { maxBuffer: 8_000_000 },
  ),
  signal = [];
const bilinear = (x, y) => {
  const a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b;
  return (
    (1 - v) * ((1 - u) * gray[b * 2500 + a] + u * gray[b * 2500 + a + 1]) +
    v * ((1 - u) * gray[(b + 1) * 2500 + a] + u * gray[(b + 1) * 2500 + a + 1])
  );
};
for (let i = 0; i < 4096; i++) {
  const a = (i / 4096) * Math.PI * 2;
  let sum = 0,
    count = 0;
  for (let radius = 55; radius < 89; radius += 0.5) {
    sum += bilinear(
      MEDI_MOBIL_IMAGE.dome[0] + radius * Math.cos(a),
      MEDI_MOBIL_IMAGE.dome[1] + radius * Math.sin(a),
    );
    count++;
  }
  signal.push(sum / count);
}
const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
const harmonicPeaks = Array.from({ length: 45 }, (_, j) => {
  const frequency = j + 35;
  let re = 0,
    im = 0;
  signal.forEach((v, i) => {
    const a = (i / 4096) * Math.PI * 2 * frequency;
    re += (v - mean) * Math.cos(a);
    im += (v - mean) * Math.sin(a);
  });
  return { frequency, strength: Math.hypot(re, im) };
}).sort((a, b) => b.strength - a.strength);
assert.equal(
  harmonicPeaks[0].frequency,
  r.ribs,
  "Image-measured radial rib count differs from model",
);
const edges = MEDI_MOBIL_IMAGE.roofEdges.map((pixel) => ({
  pixel,
  radiusMeters:
    Math.hypot(
      pixel[0] - mediPixel(r.center)[0],
      pixel[1] - mediPixel(r.center)[1],
    ) / 5,
}));
edges.forEach((e) => assert.ok(Math.abs(e.radiusMeters - r.roofRadius) < 0.45));
const vehicles = l.cars.map((c, i) => ({
  id: c.id,
  imagePixel: MEDI_MOBIL_IMAGE.vehicles[i].slice(0, 2),
  modelCenter: c.center,
  footprint: c.footprint,
  maximumTyreErrorMeters: Math.max(
    ...c.contacts.map((p) =>
      Math.abs(
        p.world[1] - terrainSurfaceHeight(data, p.world[0], p.world[2]) - 0.009,
      ),
    ),
  ),
}));
const points = (p) =>
    p
      .map(mediPixel)
      .map((p) => p.join(","))
      .join(" "),
  im = readFileSync(
    join(root, "public/neighborhood/halle-oebisfelder/orthophoto.jpg"),
  ).toString("base64");
const ground = b.ground,
  source = [];
for (let i = 0; i < ground.length; i += 9)
  source.push(
    `<polygon points="${points([
      [ground[i], ground[i + 2]],
      [ground[i + 3], ground[i + 5]],
      [ground[i + 6], ground[i + 8]],
    ])}" stroke="#ff9e38"/>`,
  );
const center = mediPixel(r.center),
  overlay = `${l.surfaces.map((s) => `<polygon points="${points(s.polygon)}" stroke="#62efff"/>`).join("")}${l.cars.map((c) => `<polygon points="${points(c.footprint)}" stroke="#f54eeb"/>`).join("")}<circle cx="${center[0]}" cy="${center[1]}" r="${r.roofRadius * 5}" stroke="#f7ff48"/>${MEDI_MOBIL_IMAGE.roofEdges.map(([x, y]) => `<path d="M${x - 3},${y}h6 M${x},${y - 3}v6" stroke="#ff5e3a"/>`).join("")}`;
const pane = (x, marks) =>
  `<svg x="${x}" y="54" width="690" height="920" viewBox="610 1040 345 460"><image width="2500" height="2500" href="data:image/jpeg;base64,${im}"/><g fill="none" stroke-width=".65">${marks}</g></svg>`;
writeFileSync(
  join(out, "alignment.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1010"><rect width="1400" height="1010" fill="#20262c"/><g fill="white" font-family="sans-serif" font-size="17"><text x="12" y="25">Official DOP20, north up | left: source image | right: modeled roof, paving and full vehicle envelopes</text><text x="12" y="47">Yellow roof · orange retained source footprint · cyan paving · magenta mirror envelopes · red independent edge picks</text></g>${pane(0, "")}${pane(705, source.join("") + overlay)}<text x="12" y="995" fill="white" font-family="sans-serif" font-size="14">Image interpretation, not survey accuracy. Hidden garden edges/fixtures remain estimates. Visual comparison is required alongside numerical checks.</text></svg>`,
);
const report = {
  buildingId: MEDI_MOBIL_ID,
  sourceBounds: b.bounds,
  center: r.center,
  roofRadiusMeters: r.roofRadius,
  roofRibs: r.ribs,
  imageHarmonicPeaks: harmonicPeaks.slice(0, 6),
  surfaces: l.surfaces,
  independentRoofEdgeChecks: edges,
  maximumRoofEdgeErrorMeters: Math.max(
    ...edges.map((e) => Math.abs(e.radiusMeters - r.roofRadius)),
  ),
  vehicles,
  limitations: [
    "Roof profile from 1m DOM and public ground views; rib count from DOP radial analysis. Original LoD2 arrays retained.",
    "Image footprints and vehicle centres can be checked; obscured fixture offsets are not measured accurately.",
    "No confidently identifiable new manhole lid in the inspected approaches. This is not a claim that no buried/hidden covers exist.",
    "Representative vehicle identities, colors and mixed-date occupancy; fictional plates. No panorama pixels embedded.",
  ],
};
writeFileSync(join(out, "proof.json"), JSON.stringify(report, null, 2) + "\n");
console.log(
  `Medi mobil proof: ${vehicles.length} cars, roof edge maximum error ${report.maximumRoofEdgeErrorMeters.toFixed(3)}m; inspect outputs/medi-mobil-audit/alignment.svg.`,
);
