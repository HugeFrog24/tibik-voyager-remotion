import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CLASSROOM_CHAIR,
  CLASSROOM_BRAILLER,
  classroomBayAt,
  classroomBoardZ,
  classroomRegistration,
  classroomDesks,
  classroomDoors,
  classroomStorage,
  classroomWorldPoint,
  classroomDeskFootprint,
  classroomSink,
} from "../src/neighborhood/classroomLayout.ts";
import { classroomFitReport } from "./lib/classroomFit.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dest = path.join(root, ".private/neighborhood/references/classroom");
const data = JSON.parse(
  fs.readFileSync(
    path.join(root, "public/neighborhood/halle-oebisfelder/scene.json"),
  ),
);
const r = classroomRegistration(data),
  desks = classroomDesks(r),
  doors = classroomDoors(r),
  storage = classroomStorage(r),
  sink = classroomSink();
const fit = classroomFitReport(data);
fs.writeFileSync(
  path.join(dest, "classroom-building-fit.json"),
  JSON.stringify(fit, null, 2),
);
const corners = [
  [0, 0],
  [r.width, 0],
  [r.width, r.depth],
  [0, r.depth],
].map(([x, z]) => classroomWorldPoint(r, [x, 0, z]).toArray());
const report = {
  units: "metres",
  floorLabel: "4th / rooftop level (later user correction)",
  accuracy:
    "Video-interpreted reconstruction with user plan corrections, built in the school coordinate system; exact shared modeled joinery, no calibrated interior survey.",
  registration: r,
  worldCorners: corners,
  doors,
  desks,
  storage,
  sink,
  brailler: CLASSROOM_BRAILLER,
  fit,
  provenance: {
    source:
      "Private architectural reference footage and retained public survey geometry; source media is not distributed.",
  },
  braillerReference: {
    url: "https://www.perkins.org/perkins-brailler/",
    blueReference:
      "https://brailler.perkins.org/collections/perkins-braillers/products/perkins-brailler",
    scope:
      "Generic classic mechanical appearance; exact historic classroom device not identified.",
  },
  reviewFlags: [
    "Exact as-built partition thickness/line within retained envelope",
    "Partially occluded furniture dimensions and offsets",
    "Existing interpreted north exterior window schedule is retained; not independently established by interior footage",
    "Hidden utility connections and device functions",
    "Difference between 2012 and 2016 furniture",
  ],
};
fs.writeFileSync(
  path.join(dest, "classroom-layout.json"),
  JSON.stringify(report, null, 2),
);
const X = 150,
  Y = 205,
  S = 100,
  W = r.width * S,
  D = r.depth * S;
const rect = (x, y, w, h, fill, stroke = "#4d5c53", sw = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const text = (x, y, t, size = 17, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${t}</text>`;
const pieces = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="1180" viewBox="0 0 1100 1180"><rect width="1100" height="1180" fill="#f5f2e8"/><g font-family="Arial,sans-serif" fill="#283d39">`,
  text(45, 50, "CLASSROOM · 2. OBERGESCHOSS", 29, 'font-weight="bold"'),
  text(
    45,
    85,
    "North-up review plan · 2016 furniture · user-confirmed wall orientation",
  ),
  text(
    45,
    115,
    "Dimensions and obscured positions are interpreted from footage; not a measured interior plan.",
    16,
  ),
  rect(X, Y, W, D, "#b59a68", "#576158", 6),
];
pieces.push(
  rect(X + 3, Y + 3, W - 6, classroomBayAt(r) * S - 3, "#c9b387", "none"),
  `<path d="M${X} ${Y + classroomBayAt(r, 0) * S}L${X + W} ${Y + classroomBayAt(r, r.width) * S}" stroke="#4b6c71" stroke-width="3" stroke-dasharray="9 6"/>`,
  text(
    X + W / 2,
    Y + 40,
    `LOW CEILING BAY · ~${classroomBayAt(r).toFixed(2)} m deep`,
    16,
    'text-anchor="middle"',
  ),
);
for (const win of r.windows)
  pieces.push(
    rect(
      X + (win.x - win.width / 2) * S,
      Y + D - 4,
      win.width * S,
      8,
      "#92b9c9",
      "#56768b",
      2,
    ),
  );
pieces.push(
  rect(X - 4, Y + (classroomBoardZ(r) - 1.34) * S, 8, 2.68 * S, "#225f49"),
  rect(
    X + W - (storage.depth + 0.08) * S,
    Y + storage.z * S,
    storage.depth * S,
    storage.width * S,
    "#bd915b",
  ),
);
for (let i = 1; i < 3; i++)
  pieces.push(
    `<path d="M${X + W - (storage.depth + 0.08) * S} ${Y + (storage.z + (i * storage.width) / 3) * S}h${storage.depth * S}" stroke="#715c3e"/>`,
  );
pieces.push(rect(X + 2.08 * S, Y + 3, 2.94 * S, 7, "#ad8b59"));
for (const a of desks) {
  const { w: ew, h: ns } = classroomDeskFootprint(a);
  const color =
    a.kind === "teacher"
      ? "#d5c5a6"
      : a.kind === "equipment"
        ? "#b8cbd0"
        : "#e6e3c9";
  pieces.push(
    rect(X + (a.x - ew / 2) * S, Y + (a.z - ns / 2) * S, ew * S, ns * S, color),
  );
  pieces.push(
    text(
      X + (a.x + (a.kind === "braille" ? -0.62 : 0)) * S,
      Y + a.z * S + 5,
      a.id,
      16,
      'text-anchor="middle"',
    ),
  );
  if (a.kind === "braille") {
    pieces.push(
      rect(
        X + (a.x - CLASSROOM_BRAILLER.width / 2) * S,
        Y + (a.z - CLASSROOM_BRAILLER.depth / 2) * S,
        CLASSROOM_BRAILLER.width * S,
        CLASSROOM_BRAILLER.depth * S,
        CLASSROOM_BRAILLER.bodyBlue,
      ),
    );
    pieces.push(
      rect(
        X + (a.x - 0.15) * S,
        Y + (a.z + 0.1) * S,
        0.3 * S,
        0.035 * S,
        "#eeeedd",
      ),
    );
  }
  if (a.kind !== "equipment")
    pieces.push(
      rect(
        X + (a.x + CLASSROOM_CHAIR.seatOffset * Math.cos(a.yaw) - 0.2) * S,
        Y + (a.z - CLASSROOM_CHAIR.seatOffset * Math.sin(a.yaw) - 0.2) * S,
        0.4 * S,
        0.4 * S,
        "#bc8f59",
      ),
    );
}
pieces.push(
  rect(
    X + (sink.x - sink.width / 2) * S,
    Y + (sink.z - sink.depth / 2) * S,
    sink.width * S,
    sink.depth * S,
    "#eeeedd",
  ),
  text(X + sink.x * S, Y + sink.z * S + 4, "Sink", 12, 'text-anchor="middle"'),
);
for (const d of doors) {
  const x = d.wall === "west" ? X : X + W,
    y = Y + (d.center - d.width / 2) * S;
  pieces.push(
    rect(x - 5, y, 10, d.width * S, "#41478d", "#41478d"),
    text(
      d.wall === "west" ? X - 100 : X + W + 15,
      y + 25,
      d.wall === "west" ? "West door" : "Stair door",
      15,
    ),
  );
}
pieces.push(
  text(
    X + W / 2,
    Y - 28,
    `~${r.width.toFixed(2)} m`,
    18,
    'text-anchor="middle"',
  ),
  text(X + W + 24, Y + D / 2, `~${r.depth.toFixed(2)} m`, 18),
  text(
    X + W / 2,
    Y - 60,
    "NORTH · solid noticeboard wall beyond lower bay",
    18,
    'text-anchor="middle"',
  ),
  text(
    X + W / 2,
    Y + D + 38,
    "SOUTH · eight shared exterior window units",
    18,
    'text-anchor="middle"',
  ),
  text(
    45,
    1000,
    "WEST: paired chalkboard + rolled screen. EAST: entrance under low ceiling, then open/glazed/solid storage.",
    16,
  ),
  text(
    45,
    1032,
    "P1–P7: pupils. W1–W2: window stations. T1: east-facing teacher. B1: south-facing braille desk. Eleven tables.",
    16,
  ),
  text(
    45,
    1064,
    "Pupil chair-back clearance: at least 0.50 m; after 0.25 m pullback: at least 0.25 m.",
    16,
  ),
  text(
    45,
    1096,
    "Bay existence confirmed by user/videos/aerial; partition depth and furniture dimensions remain interpreted.",
    16,
  ),
  text(
    45,
    1140,
    "Shared plan and in-building model. Dashed line: ceiling step / clerestory, with open floor below.",
    15,
  ),
  "</g></svg>",
);
fs.writeFileSync(path.join(dest, "classroom-plan.svg"), pieces.join("\n"));
console.log(
  `Registered classroom ${r.width.toFixed(3)} x ${r.depth.toFixed(3)} m; floor Y ${r.floor.toFixed(3)}; ${desks.length} tables. Shared SVG/JSON written.`,
);
