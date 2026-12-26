import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { residentialForecourtLayout } from "../src/neighborhood/residentialForecourtLayout.ts";
import { RESIDENTIAL_CAR_ANCHORS } from "../src/neighborhood/residentialForecourtAnchors.ts";
import { easternStreetPlan } from "../src/neighborhood/zscherbenerEastStreetLayout.ts";
import { terrainSurfaceHeight } from "../src/neighborhood/neighborhoodData.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";

/** Reproducible image overlay, not an automatic declaration of alignment.
 * Open alignment.svg beside the native inspection view and judge the fit. */
const root = resolve(import.meta.dirname, ".."),
  output = join(root, "outputs/residential-frontage-audit"),
  data = JSON.parse(
    readFileSync(
      join(root, "public/neighborhood/halle-oebisfelder/scene.json"),
    ),
  ),
  layout = residentialForecourtLayout(data),
  plan = easternStreetPlan(data),
  parking = plan.roads.find((p) => p.id === "frontage-parking-apron"),
  image = readFileSync(
    join(root, "public/neighborhood/halle-oebisfelder/orthophoto.jpg"),
  ).toString("base64");
mkdirSync(output, { recursive: true });
const cars = layout.cars.map((car, i) => {
  const [px, py] = RESIDENTIAL_CAR_ANCHORS[i],
    error = Math.hypot(
      car.center[0] - (px / 5 - 250),
      car.center[1] - (py / 5 - 250),
    ),
    contactError = Math.max(
      ...car.contacts.map((p) =>
        Math.abs(
          p.world[1] -
            terrainSurfaceHeight(data, p.world[0], p.world[2]) -
            0.002,
        ),
      ),
    );
  assert.ok(error < 0.6, `${car.id}: image centre deviation`);
  assert.ok(
    car.footprint.every((p) => pointInGroundPolygon(...p, parking.polygon)),
    `${car.id}: mirror envelope off concrete`,
  );
  assert.ok(contactError < 1e-7, `${car.id}: unsupported tyre`);
  return {
    id: car.id,
    imagePixel: [px, py],
    modelCenter: car.center,
    errorMeters: error,
    maximumTyreErrorMeters: contactError,
  };
});
const points = (polygon) =>
    polygon.map(([x, z]) => `${(x + 250) * 5},${(z + 250) * 5}`).join(" "),
  shapes = [];
for (const p of plan.roads.filter((p) =>
  ["residential-frontage-lane", "frontage-parking-apron"].includes(p.id),
))
  shapes.push(
    `<polygon points="${points(p.polygon)}" stroke="${p === parking ? "#ffd641" : "#f45041"}"/>`,
  );
shapes.push(`<polygon points="${points(layout.soil)}" stroke="#5af582"/>`);
layout.cars.forEach((car, i) => {
  shapes.push(`<polygon points="${points(car.footprint)}" stroke="#00f5ff"/>`);
  const [px, py] = RESIDENTIAL_CAR_ANCHORS[i];
  shapes.push(
    `<path d="M${px - 2.5} ${py}h5 M${px} ${py - 2.5}v5" stroke="#ff00ff"/>`,
  );
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="374" viewBox="0 0 1400 374"><rect width="1400" height="374" fill="#20242a"/><text x="10" y="23" fill="white" font-family="sans-serif" font-size="15">DOP20: yellow parking | red aisle | green soil | cyan mirror envelopes | magenta independent image picks</text><svg x="0" y="42" width="1400" height="300" viewBox="1450 1475 700 150"><image width="2500" height="2500" href="data:image/jpeg;base64,${image}"/><g fill="none" stroke-width="1.5">${shapes.join("")}</g></svg><text x="10" y="363" fill="white" font-family="sans-serif" font-size="14">10px/metre. Image interpretation, not survey accuracy. Inspect visually; coordinate tests cannot establish the source interpretation.</text></svg>`;
writeFileSync(join(output, "alignment.svg"), svg);
const report = {
  crs: "EPSG:25832",
  pixelMapping: "px=(X+250)*5; py=(Z+250)*5",
  cars,
  maximumCarAnchorErrorMeters: Math.max(...cars.map((c) => c.errorMeters)),
  parkingDepthMeters: 5.2,
  accessAisleWidthMeters: 3.2,
  limitations:
    "Image interpretation: car centres within0.6m of manually picked pixels; fixture and obscured edge estimates roughly1m. Does not verify every hidden cover, car identity, or an exact finished-ground survey. Visual source comparison remains required.",
};
writeFileSync(
  join(output, "proof.json"),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  `Wrote image overlay and numeric report to outputs/residential-frontage-audit; ${cars.length} cars, max image-centre deviation ${report.maximumCarAnchorErrorMeters.toFixed(2)}m.`,
);
