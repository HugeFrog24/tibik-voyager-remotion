import { registrationErrorStats } from "./lib/registration-error-stats.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import {
  RUNNING_TRACK as config,
  runningTrackLayout,
  trackParts,
  trackSample,
} from "../src/neighborhood/runningTrackLayout.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))),
  assets = path.join(root, "public/neighborhood/halle-oebisfelder");
const layout = runningTrackLayout();
// Centers of visible color bands in the unchanged DOP20, sampled at the listed
// world sections. Shaded/occluded stretches are deliberately not fit anchors.
const straights = [
  ["west", 61.9, -22],
  ["west", 62.1, -15],
  ["west", 62.3, -5],
  ["west", 62.7, 5],
  ["west", 62.9, 15],
  ["west", 63.1, 25],
  ["east", 105.0, -22],
  ["east", 105.0, -15],
  ["east", 105.8, 15],
  ["east", 106.2, 25],
  ["north", 70, -29.8],
  ["north", 75, -29.9],
  ["north", 80, -30.2],
  ["north", 85, -30.2],
  ["north", 96, -30.5],
  ["south", 70, 33.8],
  ["south", 75, 33.8],
  ["south", 80, 33.4],
  ["south", 85, 33.2],
  ["south", 96, 33.3],
].map(([side, x, z]) => ({
  side,
  point: [x, z],
  pixel: [1250 + 5 * x, 1250 + 5 * z],
}));
const joins = [
  { part: "north-west bend", t: 1, point: [66.9, -29.65] },
  { part: "north-west bend", t: 0, point: [61.9, -24.5] },
  { part: "north-east bend", t: 0, point: [99.8, -30.55] },
  { part: "north-east bend", t: 1, point: [105.0, -25.5] },
  { part: "south-west bend", t: 1, point: [63.3, 29.5] },
  { part: "south-east bend", t: 0, point: [106.3, 28.7] },
];
const segmentDistance = (p, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(
      0,
      Math.min(
        1,
        ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz),
      ),
    );
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
};
const residuals = straights.map((a) => ({
  ...a,
  distanceMeters: Math.min(
    ...layout.centerline
      .slice(1)
      .map((b, i) => segmentDistance(a.point, layout.centerline[i], b)),
  ),
}));
const jointResiduals = (radius) =>
  joins.map((a) => {
    const part = trackParts(radius).find((p) => p.id === a.part),
      predicted = trackSample(part, a.t);
    return {
      ...a,
      predicted,
      distanceMeters: Math.hypot(
        a.point[0] - predicted[0],
        a.point[1] - predicted[1],
      ),
    };
  });
const stats = (a) => registrationErrorStats(a.map((p) => p.distanceMeters));
const report = {
  source: "orthophoto.jpg",
  sha256: createHash("sha256")
    .update(fs.readFileSync(path.join(assets, "orthophoto.jpg")))
    .digest("hex"),
  imageSize: [2500, 2500],
  metersPerPixel: 0.2,
  registration: "local X/Z=(pixel-1250)*0.2; north-up",
  userReference:
    "user-supplied Google Maps satellite view, requested running loop and corner paint",
  config,
  visibleStraightAnchors: residuals,
  visibleCornerTransitions: jointResiduals(config.southRadius),
  refinement: {
    initialSouthRadiusMeters: config.northRadius,
    initialJoinFit: stats(jointResiduals(config.northRadius)),
    refinedSouthRadiusMeters: config.southRadius,
    finalJoinFit: stats(jointResiduals(config.southRadius)),
  },
  visibleStraightFit: stats(residuals),
  limitations:
    "Residuals measure agreement with interpreted raster anchors, not survey accuracy. Nominal 0.2 m pixels, soft edges and tree shadows limit precision. Hidden south/east sections follow the fitted continuous loop; colors/widths/paint are estimates.",
};
fs.writeFileSync(
  path.join(assets, "references/running-track-registration.json"),
  JSON.stringify(report, null, 2),
);
fs.writeFileSync(
  path.join(root, "renders/running-track-layout.json"),
  JSON.stringify(layout),
);
console.log(
  JSON.stringify(
    {
      straight: report.visibleStraightFit,
      initialJoins: report.refinement.initialJoinFit,
      refinedJoins: report.refinement.finalJoinFit,
    },
    null,
    2,
  ),
);
