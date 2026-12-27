import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const root = resolve(import.meta.dirname, "..");
const file = resolve(root, "public/neighborhood/halle-oebisfelder/scene.json");
const data = JSON.parse(readFileSync(file, "utf8"));
const schoolId = "DEST_DESTLIKA0000SG35";
const bounds = [-95, -92, 137, 100];
const intersects = (b) =>
  b[2] >= bounds[0] &&
  b[0] <= bounds[2] &&
  b[3] >= bounds[1] &&
  b[1] <= bounds[3];
const footprint = (vertices) => {
  const paths = [];
  for (let i = 0; i < vertices.length; i += 9)
    paths.push(
      `M${vertices[i]},${vertices[i + 2]}L${vertices[i + 3]},${vertices[i + 5]}L${vertices[i + 6]},${vertices[i + 8]}Z`,
    );
  return paths.join("");
};
const buildings = data.buildings.filter((b) => intersects(b.bounds));
const roadKinds = new Set([
  "residential",
  "service",
  "tertiary",
  "secondary",
  "unclassified",
  "living_street",
]);
const roads = data.paths.filter(
  (p) =>
    roadKinds.has(p.kind) &&
    p.points.some(
      (v) =>
        v[0] >= bounds[0] - 30 &&
        v[0] <= bounds[2] + 30 &&
        v[2] >= bounds[1] - 30 &&
        v[2] <= bounds[3] + 30,
    ),
);
const campus = data.perimeterWays.find((p) => p.tags.amenity === "school");
const output = resolve(root, "public/thumbnail-assets");
mkdirSync(output, { recursive: true });
const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="-95 -92 232 192" role="img" aria-label="Simplified registered map of the LBZ school in Halle. The bright school footprint retains its courtyard holes. North is up in the project grid."><rect x="-95" y="-92" width="232" height="192" fill="#173a4e"/>`,
  `<polygon points="${campus.points.map((p) => p.join(",")).join(" ")}" fill="#245850"/>`,
];
for (const p of roads) {
  const points = p.points.map((v) => `${v[0]},${v[2]}`).join(" ");
  const width = p.kind === "service" ? 5 : p.kind === "tertiary" ? 11 : 8;
  svg.push(
    `<polyline points="${points}" fill="none" stroke="#b0c1ba" stroke-width="${width + 1.6}" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${points}" fill="none" stroke="#526f7a" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`,
  );
}
for (const b of buildings)
  svg.push(
    `<path d="${footprint(b.ground)}" fill="${b.id === schoolId ? "#fff6dd" : "#76939b"}" stroke="${b.id === schoolId ? "#fff6dd" : "#76939b"}" stroke-width=".18"/>`,
  );
svg.push(
  '<path d="M-61 -61L-61 -40L12 -40L12 -31" fill="none" stroke="#ffd34b" stroke-width="2.6" stroke-linejoin="round"/><circle cx="12" cy="-31" r="3.8" fill="#ffd34b" stroke="#173a4e" stroke-width="1.2"/><path d="M110 -71L114 -59L106 -59Z" fill="#fff6dd"/></svg>',
);
writeFileSync(resolve(output, "campus-map.svg"), svg.join("\n") + "\n");
writeFileSync(
  resolve(output, "map-source.json"),
  JSON.stringify(
    {
      sceneSha256: createHash("sha256")
        .update(readFileSync(file))
        .digest("hex"),
      schoolId,
      bounds,
      buildingCount: buildings.length,
      roads: roads.map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
      method:
        "Orthographic source LoD2 ground triangles and retained local road axes; diagrammatic colors/road widths, project grid north. Not a new survey or satellite screenshot.",
      credits:
        "GeoBasis-DE / LVermGeo ST, dl-de/by-2-0; OpenStreetMap contributors, ODbL.",
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `Prepared campus map: ${buildings.length} actual building footprints, ${roads.length} retained road ways`,
);
