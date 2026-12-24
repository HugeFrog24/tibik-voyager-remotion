import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  GYM_INTERIOR as G,
  gymRegistration,
  gymDoors,
  gymFloorMarkings,
} from "../src/neighborhood/schoolGymLayout.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dest = path.join(
  root,
  ".private/neighborhood/references/turnhalle-20160315",
);
fs.mkdirSync(dest, { recursive: true });
const data = JSON.parse(
  fs.readFileSync(
    path.join(root, "public/neighborhood/halle-oebisfelder/scene.json"),
  ),
);
const r = gymRegistration(data),
  doors = gymDoors(r),
  markings = gymFloorMarkings(r);
const S = 39,
  X = 230,
  Y = 175,
  w = r.width * S,
  l = r.length * S;
const rect = (x, y, w, h, fill, stroke = "none", sw = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const text = (x, y, t, size = 17, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${t}</text>`;
const parts = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1150" viewBox="0 0 1000 1150"><defs><pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10L10 0" stroke="#c6c6bd" stroke-width="1"/></pattern></defs><rect width="1000" height="1150" fill="#f5f2e8"/><g font-family="Arial,sans-serif" fill="#283d39">`,
  text(48, 58, "TURNHALLE · PERMANENT INTERIOR", 29, 'font-weight="bold"'),
  text(48, 91, "March 15, 2016 footage · north-up interpretation"),
  text(
    48,
    119,
    "Surveyed hall envelope; internal offsets, fixtures and court dimensions are estimates.",
    16,
  ),
  rect(
    X - G.corridorWidth * S,
    Y,
    G.corridorWidth * S,
    l,
    "url(#hatch)",
    "#68736a",
    2,
  ),
  rect(X, Y, w, l, G.colors.border, "#4e5e52", 4),
  rect(
    X + G.border * S,
    Y + G.border * S,
    w - 2 * G.border * S,
    l - 2 * G.border * S,
    G.colors.floor,
  ),
];
for (const a of markings.lines)
  parts.push(
    rect(
      X + (a.x - a.width / 2) * S,
      Y + (a.z - a.depth / 2) * S,
      a.width * S,
      a.depth * S,
      a.color,
    ),
  );
for (const a of markings.rings)
  parts.push(
    `<circle cx="${X + a.x * S}" cy="${Y + a.z * S}" r="${a.radius * S}" fill="none" stroke="${G.colors.yellow}" stroke-width="1.5"/>`,
  );
for (let i = 0; i < 10; i++)
  parts.push(
    rect(
      X + w - 4,
      Y +
        ((i + 0.5) * r.windowPitch - G.endInset - (r.windowPitch - 0.22) / 2) *
          S,
      8,
      (r.windowPitch - 0.22) * S,
      "#87c5d5",
      "#4f7c82",
    ),
  );
for (const d of doors) {
  const side = d.wall === "west" || d.wall === "east",
    xx = d.wall === "west" ? X : d.wall === "east" ? X + w : X + d.center * S,
    yy = d.wall === "north" ? Y : d.wall === "south" ? Y + l : Y + d.center * S;
  parts.push(
    rect(
      xx - (side ? 5 : (d.width * S) / 2),
      yy - (side ? (d.width * S) / 2 : 5),
      side ? 10 : d.width * S,
      side ? d.width * S : 10,
      "#b58453",
      "#6f654b",
      1.5,
    ),
  );
}
parts.push(
  rect(
    X + w * 0.77 - 1.14 * S,
    Y + l + 5,
    2.28 * S,
    1.7 * S,
    "url(#hatch)",
    "#8b8b7b",
  ),
  text(X + w * 0.77 - 45, Y + l + 45, "Store recess", 14),
);
for (const z of [0.72, r.length - 0.72])
  parts.push(
    rect(
      X + w / 2 - 0.9 * S,
      Y + z * S - 3,
      1.8 * S,
      6,
      "#efeee7",
      "#202f2b",
      2,
    ),
    `<circle cx="${X + w / 2}" cy="${Y + (z < 2 ? 1.05 : r.length - 1.05) * S}" r="9" fill="none" stroke="#b33e34" stroke-width="2"/>`,
  );
parts.push(
  rect(
    X + 5,
    Y + r.length * G.westLadderFraction * S - 0.95 * S,
    0.25 * S,
    1.9 * S,
    "#b5834c",
    "#5f5f4c",
  ),
  text(52, Y + l / 2, "Flur", 21),
  text(43, Y + l / 2 + 25, "schematic", 14),
  text(43, Y + l / 2 + 46, "width ~2.1 m", 14),
);
for (const t of G.utilityBayFractions)
  parts.push(
    rect(X + 1, Y + r.length * (1 - t) * S - 0.08 * S, 4, 0.16 * S, "#3e4e45"),
  );
parts.push(
  text(X + w + 36, Y + 65, "EAST", 20, 'font-weight="bold"'),
  text(X + w + 36, Y + 91, "High windows", 17),
  text(X + w + 36, Y + 116, "Raised blind stacks", 16),
  text(X + w + 36, Y + 140, "Pull cords / wall vents", 16),
  text(X + w + 36, Y + l / 2 - 16, "Timber inner exit", 16),
  text(X + w + 36, Y + l / 2 + 8, "at existing stair entry", 15),
  text(35, Y + l * 0.71, "WEST", 20, 'font-weight="bold"'),
  text(35, Y + l * 0.71 + 26, "Climbing wall", 16),
  text(35, Y + l * 0.71 + 49, "4 white utility bays", 15),
  text(
    X + w / 2,
    Y - 32,
    `~${r.width.toFixed(2)} m clear width`,
    17,
    'text-anchor="middle"',
  ),
  text(X + w + 40, Y + l * 0.8, `~${r.length.toFixed(2)} m`, 17),
  text(X + w + 40, Y + l * 0.8 + 25, "clear length", 15),
  `<path d="M875 220V160M875 160L867 176M875 160L883 176" fill="none" stroke="#283d39" stroke-width="3"/>`,
  text(867, 144, "N", 20),
  text(
    48,
    1030,
    "Observed: paneling, high glazing, vents, two baskets, climbing fixtures, doors and ceiling lights.",
    16,
  ),
  text(
    48,
    1057,
    "Interpreted: corridor width, exact fixture offsets, hidden store depth, line radii, blind detail.",
    16,
  ),
  text(
    48,
    1084,
    "Omitted by request: mats, vaulting horse/box, springboards, balls, people and activity props.",
    16,
  ),
  text(
    48,
    1115,
    "3D views and this plan share schoolGymLayout.ts. No photogrammetric accuracy is claimed.",
    15,
  ),
  "</g></svg>",
);
fs.writeFileSync(path.join(dest, "turnhalle-plan.svg"), parts.join("\n"));
fs.writeFileSync(
  path.join(dest, "turnhalle-layout.json"),
  JSON.stringify(
    {
      date: "2016-03-15",
      registration: r,
      doors,
      markings,
      fixtures: G,
      units: "metres",
      accuracy:
        "registered visual reconstruction; not a measured interior survey",
    },
    null,
    2,
  ),
);
console.log(
  `Turnhalle clear envelope: ${r.width.toFixed(3)} x ${r.length.toFixed(3)} m; floor ${r.floor.toFixed(3)} m local Y. Wrote shared plan/layout.`,
);
