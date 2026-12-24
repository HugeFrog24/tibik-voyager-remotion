import { registrationErrorStats } from "./lib/registration-error-stats.mjs";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  LONG_JUMP,
  FIELD_TRAMPOLINE,
  sportsFieldDetailsLayout,
  jumpWorld,
} from "../src/neighborhood/sportsFieldDetailsLayout.ts";
import {
  SPORTS_GOALS,
  goalWorld,
} from "../src/neighborhood/sportsGoalsLayout.ts";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const assets = path.join(root, "public/neighborhood/halle-oebisfelder");
const anchors = [
  {
    feature: "pit north-west",
    observed: [88.3, -26.1],
    predicted: jumpWorld([-LONG_JUMP.pitWidth / 2, -LONG_JUMP.pitLength / 2]),
  },
  {
    feature: "pit north-east",
    observed: [94.6, -26.3],
    predicted: jumpWorld([LONG_JUMP.pitWidth / 2, -LONG_JUMP.pitLength / 2]),
  },
  {
    feature: "pit south-west",
    observed: [88.5, -17.8],
    predicted: jumpWorld([-LONG_JUMP.pitWidth / 2, LONG_JUMP.pitLength / 2]),
  },
  ...[
    [-12, 91.8],
    [-10, 91.7],
    [-6, 92.3],
    [-2, 92.4],
    [2, 92.5],
    [6, 92.5],
    [7, 92.5],
  ].map(([z, x]) => {
    const v =
      (z -
        LONG_JUMP.pitCenter[1] -
        LONG_JUMP.runwayOffset * Math.sin(LONG_JUMP.angle)) /
      Math.cos(LONG_JUMP.angle);
    return {
      feature: `visible red center at Z ${z}`,
      observed: [x, z],
      predicted: jumpWorld([LONG_JUMP.runwayOffset, v]),
    };
  }),
];
for (const a of anchors)
  a.residualMeters = Math.hypot(
    a.observed[0] - a.predicted[0],
    a.observed[1] - a.predicted[1],
  );
const report = {
  source: "orthophoto.jpg",
  sha256: createHash("sha256")
    .update(fs.readFileSync(path.join(assets, "orthophoto.jpg")))
    .digest("hex"),
  imageSize: [2500, 2500],
  metersPerPixel: 0.2,
  registration: "local X/Z=(pixel-1250)*0.2; north-up",
  longJump: LONG_JUMP,
  trampoline: FIELD_TRAMPOLINE,
  soccerGoals: {
    ...SPORTS_GOALS,
    centers: [goalWorld(-1, 0, 0), goalWorld(1, 0, 0)],
  },
  anchors,
  anchorFit: registrationErrorStats(anchors.map((a) => a.residualMeters)),
  limitations:
    "Long-jump dimensions are interpreted from DOP20, with tree-shadow occlusion. North pit is covered/gray in aerial; user specifies sand. Connection under foliage is inferred. Trampoline is user-marked, not a measured/independently identified aerial object; footprint, weave and 35 mm border are estimates. Residuals are agreement with raster interpretation, not survey accuracy. Original rasters, source terrain and tree locations remain unchanged.",
};
fs.writeFileSync(
  path.join(assets, "references/sports-field-details-registration.json"),
  JSON.stringify(report, null, 2),
);
fs.writeFileSync(
  path.join(root, "renders/sports-field-details-layout.json"),
  JSON.stringify(sportsFieldDetailsLayout()),
);
console.log(JSON.stringify(report.anchorFit));
