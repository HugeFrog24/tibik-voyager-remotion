import fs from "node:fs";
import crypto from "node:crypto";
import {
  AULA,
  AULA_SERVICE,
  aulaRegistration,
  aulaAudience,
  aulaDining,
  aulaDoors,
  aulaWallOpenings,
  aulaWorldPoint,
  aulaStageSteps,
  aulaStageLanding,
} from "../src/neighborhood/aulaLayout.ts";
import {
  AULA_EAST_DOOR_OFFSETS,
  AULA_NORTH_DOOR_OFFSETS,
  AULA_KITCHEN_BOUNDARY_OFFSETS,
  WEST_HALL_JUNCTION_OFFSETS,
  WEST_STAIR_JUNCTION_OFFSETS,
} from "../src/neighborhood/aulaShellOpening.ts";
import {
  AULA_KITCHEN,
  aulaKitchenFit,
} from "../src/neighborhood/aulaKitchenLayout.ts";
import {
  SERVICE_CONNECTION,
  serviceConnectionLayout,
  serviceWalkPoints,
} from "../src/neighborhood/aulaConnectionLayout.ts";
import {
  westHallLayout,
  WEST_HALL,
} from "../src/neighborhood/westHallLayout.ts";
import {
  NORTH_HALLWAY,
  NORTH_SERVICE_PORTAL,
} from "../src/neighborhood/northHallwayLayout.ts";
import { SCHOOL_MAIN_FLOOR } from "../src/neighborhood/schoolInteriorDatum.ts";
const root = new URL("../", import.meta.url),
  file = new URL("public/neighborhood/halle-oebisfelder/scene.json", root);
const bytes = fs.readFileSync(file),
  data = JSON.parse(bytes),
  r = aulaRegistration(data),
  audience = aulaAudience(r),
  dining = aulaDining(r);
const dir = new URL(".private/references/aula/", root);
fs.mkdirSync(dir, { recursive: true });
const write = (name, value) =>
  fs.writeFileSync(new URL(name, dir), JSON.stringify(value, null, 2) + "\n");
write("analysis.json", {
  source: "Private architectural reference footage (not distributed)",
  durationSeconds: 156.138667,
  method:
    "Video Understanding: sparse frames over three losslessly stream-copied video-only parts, close inspection at 0 and 35 s. No audio claims.",
  sampledSecondsApproximate: [
    0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 52, 68.7, 85.3, 102, 104, 120.7,
    137.3, 154,
  ],
  observed: [
    "South recessed stage, oak surround, gray side curtains, black rear curtains",
    "Suspended rail with alternating dark/silver stage luminaires",
    "Grand piano and large decorative timber panel west of stage",
    "Broad timber east entrance, tall west glazing",
    "Plywood chairs with tubular frames, timber ceiling panels and suspended linear lights",
  ],
  userEstablished: [
    "Parquet throughout",
    "Two east entrances",
    "Revised two 8 x 10 audience banks, 160 seats",
    "Six dining tables shifted 1.2 m south",
    "North open wardrobe pavilion; original hook panel unchanged",
    "North serving hatch and staff door; redundant passage closed",
    "North upper balcony with east corridor door",
  ],
  excluded: [
    "Large temporary event monitor",
    "People, event decorations, balloons, temporary displays, tablecloths, cups and flowers",
  ],
  limits: [
    "Clip does not turn toward the north service area/balcony",
    "Dimensions and chair counts are interpreted; no photogrammetric survey",
    "Balcony level/rail and upper corridor allocation need manual review",
  ],
  sketch: "user-layout.png",
  serviceElevationSketch: "service-area-sketch.png",
  kitchenSketch: "service-kitchen-sketch.png",
  kitchen:
    "User-authorized synthesized service kitchen: white tiles, stainless sink/dishwasher/pans, tall fridge. Shared EAST red door is the marked terminal door of the north hallway; rear opening leads into enclosed staff/backstage store. User confirms all main floors are level; dimensions are estimates, not footage evidence.",
  westHallway: {
    reference: "west-hallway-sketch.png",
    basis:
      "User sketch, common-level confirmation and marked north-hall service door",
    layout:
      "North hall joins directly to west corridor along courtyard wall 64, two existing Aula gates, aquarium, Braille board and up/down dogleg stairs in source bay 97",
    northWindows:
      "Courtyard-facing south wall, source panels 118/121; windows LEFT when looking WEST toward service door",
    board:
      "Taller 1.82 x 1.85 m panel with raised red 64 mm diameter Braille dots",
    plant:
      "Tall procedural green ficus in a white pot beside aquarium, reusing perimeter leaf shaders and frame-derived wind at 30% amplitude",
  },
  serviceCorrection:
    "Unglazed serving hatch with silver top, timber apron, partial blinds and separate staff room. Frosted staff-door glass, unchanged coat-hook rail in deeper timber pavilion and menu board. Redundant passage restored to solid wall. Arrangement confirmed; dimensions estimated.",
  closeFrames: ["frame-000-00.png", "frame-035-00.png"],
  cartReferences: ["service-trolley-reference.png", "tray-rack-reference.png"],
  cartLoad:
    "Sparse crockery and loose cutlery on small dolly; seeded random tray occupancy/offsets on ten of twenty rack levels. Stable across frames.",
});
write("building-fit.json", {
  registration:
    "Retained west hall RoofSurface corners; same positioned interior in full school and inspections",
  sourceSceneSha256: crypto.createHash("sha256").update(bytes).digest("hex"),
  worldOrigin: r.origin.toArray(),
  east: r.east.toArray(),
  south: r.south.toArray(),
  clearDimensions: {
    width: r.width,
    length: r.length,
    floor: r.floor,
    ceilingWest: r.ceilingWest,
    ceilingEast: r.ceilingEast,
  },
  balcony: {
    worldFloor: r.floor + r.balcony,
    height: r.balcony,
    depth: AULA.balconyDepth,
    confidence: "User-confirmed existence; level and appearance estimated",
  },
  windowSourceWall: r.westGlazing.source.sourceWallIndex,
  windowOpenings: r.westGlazing.openings,
  doors: aulaDoors(r),
  sourceApertureOffsets: [
    ...AULA_EAST_DOOR_OFFSETS,
    ...AULA_NORTH_DOOR_OFFSETS,
    ...AULA_KITCHEN_BOUNDARY_OFFSETS,
    ...WEST_HALL_JUNCTION_OFFSETS,
    ...WEST_STAIR_JUNCTION_OFFSETS,
  ],
  wallOpenings: aulaWallOpenings(r),
  serviceArea: AULA_SERVICE,
  kitchen: {
    layout: AULA_KITCHEN,
    fit: aulaKitchenFit(r),
    reference: "service-kitchen-sketch.png",
    confidence:
      "Synthesized from user sketch; fitted to source roof and shared school registration",
  },
  commonFloor: {
    worldY: SCHOOL_MAIN_FLOOR,
    basis:
      "User confirms Aula, service and both hallways are level. Entrance-derived north datum supersedes uncertain DOM terrace estimate; absolute datum remains model-derived.",
  },
  serviceConnection: {
    config: SERVICE_CONNECTION,
    layout: serviceConnectionLayout(r),
    walkPoints: serviceWalkPoints(r).map((p) => p.toArray()),
    floorLevelDifference: 0,
    confidence:
      "One shared terminal/east-wall red leaf at common level; frame-by-frame clearance tested both directions",
  },
  westHallway: (() => {
    const h = westHallLayout(data);
    return {
      config: WEST_HALL,
      clearWidth: h.width,
      north: h.north,
      stairFront: h.stairFront,
      south: h.back,
      glazingSources: [64, 97],
      northHall: NORTH_HALLWAY,
      northJunction: NORTH_SERVICE_PORTAL,
      stairs: { up: h.up, down: h.down, steps: h.steps },
      basis:
        "Shared registered source shell, user sketch and level confirmation; fixture and interior dimensions approximate",
    };
  })(),
  audience: { count: audience.length, layout: AULA.audience, chairs: audience },
  dining,
  audiencePlacementSha256: crypto
    .createHash("sha256")
    .update(JSON.stringify(audience))
    .digest("hex"),
  chairProfile: AULA.chair,
  diningEastClusterShiftWest: AULA.diningEastClusterShift,
  stage: {
    width: AULA.stageWidth,
    wingDeckWidth: r.width,
    front: AULA.stageFront,
    rise: AULA.stageRise,
    height: AULA.stageHeight,
    steps: aulaStageSteps(r),
    landing: aulaStageLanding(r),
  },
  piano: AULA.piano,
  carts: {
    trolley: AULA.trolley,
    trayRack: AULA.trayRack,
    load: "Sparse seeded crockery/cutlery and irregularly occupied tray levels",
  },
  roomCorners: [
    [0, 0],
    [r.width, 0],
    [r.width, r.length],
    [0, r.length],
  ].map(([x, z]) => aulaWorldPoint(r, [x, 0, z]).toArray()),
  review: [
    "160 audience seats are provisional",
    "North construction dimensions and balcony level/appearance are estimates",
    "Common level is user-confirmed; absolute world datum derives from modeled north entrance, not a finished-floor survey",
    "West stair and fixture details are a sketch-based prototype; source walls and roof remain fixed",
  ],
});
console.log(
  `Aula: ${r.width.toFixed(2)} x ${r.length.toFixed(2)} m; ${audience.length} audience seats + ${dining.chairs.length} dining chairs; ${r.westGlazing.openings.length} exact shared glazed bays.`,
);
