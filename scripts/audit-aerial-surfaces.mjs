import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  PerspectiveCamera,
  Vector3,
  Raycaster,
} from "three";
import { schoolArrivalCamera } from "../src/neighborhood/schoolArrivalLayout.ts";
import { terrainSurfaceHeight } from "../src/neighborhood/neighborhoodData.ts";
import { northLandscapeLayout } from "../src/neighborhood/northLandscapeLayout.ts";
import { sealedRowPanels } from "../src/neighborhood/zscherbenerSealedLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import { SOCIAL_SAFE_FRAME as safe } from "../src/socialSafeFrame.ts";
import { schoolFilmShot } from "../src/neighborhood/schoolFilmSchedule.ts";
import { northBackgroundLayout } from "../src/neighborhood/northBackgroundLayout.ts";
const root = resolve(import.meta.dirname, ".."),
  out = join(root, "outputs/aerial-surface-audit"),
  data = JSON.parse(
    readFileSync(
      join(root, "public/neighborhood/halle-oebisfelder/scene.json"),
    ),
  );
mkdirSync(out, { recursive: true });
const material = new MeshBasicMaterial({ side: DoubleSide }),
  meshes = data.buildings.map((b) => {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute([...b.walls, ...b.roofs], 3),
    );
    const m = new Mesh(g, material);
    m.name = b.id;
    m.updateMatrixWorld();
    return m;
  });
const candidates = [
  { id: "northern-service-west", point: [130, -105] },
  { id: "northern-service-east", point: [160, -105] },
  { id: "northern-lawn-strip", point: [158, -120] },
  { id: "western-residential-forecourt", point: [-92, 63] },
  { id: "pavilion-southern-verge", point: [-87, 41] },
];
const lawns = northLandscapeLayout(data).lawns,
  background = northBackgroundLayout(data),
  rows = [];
for (const seconds of [0, 2]) {
  const p = schoolArrivalCamera(data, seconds, {
      frogScale: 0.27,
      craneHeight: 4.8,
      orbitDegrees: 60,
    }),
    camera = new PerspectiveCamera(54, 1080 / 1920, p.near, 3000);
  camera.setViewOffset(
    1080,
    1920,
    (0.5 - safe.centerX) * 1080,
    (0.5 - safe.centerY) * 1920,
    1080,
    1920,
  );
  camera.position.copy(p.eye);
  camera.lookAt(p.target);
  camera.updateMatrixWorld();
  for (const candidate of candidates) {
    const [x, z] = candidate.point,
      v = new Vector3(x, terrainSurfaceHeight(data, x, z), z),
      projected = v.clone().project(camera),
      delta = v.clone().sub(p.eye),
      ray = new Raycaster(
        p.eye,
        delta.clone().normalize(),
        0,
        delta.length() - 0.05,
      ),
      hit = ray.intersectObjects(meshes)[0];
    rows.push({
      frame: Math.round((schoolFilmShot("arrival").at + seconds) * 30),
      ...candidate,
      pixel: [(projected.x + 1) * 540, (1 - projected.y) * 960],
      insideFrustum: Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1,
      firstSourceBuildingOcclusion: hit?.object.name ?? null,
      northAuthoredLawn: lawns.some((p) =>
        pointInGroundPolygon(x, z, p.polygon),
      ),
      authoredNorthernPath: background.surfaces.find((p) =>
        pointInGroundPolygon(x, z, p.polygon))?.kind ?? null,
    });
  }
}
const point = new Vector3(-92, 0, 63),
  forecourt = sealedRowPanels(data)
    .filter((p) => p.profile === "north")
    .map((p) => {
      const v = point.clone().sub(p.origin),
        u = v.dot(p.tangent),
        out = v.dot(p.normal);
      return {
        inside:
          u >= p.bounds.left &&
          u <= p.bounds.right &&
          out >= 6.4 &&
          out <= 10.5,
        along: u,
        out,
      };
    })
    .filter((p) => p.inside);
const report = {
  snapshots: {
    arrival: [45, 105, 195, 285, 344],
    courtyardFlyby: [1935, 2010, 2084],
    departureCrane: [2235, 2325, 2414],
  },
  candidateChecks: rows,
  westernForecourtAuthoredPaving: forecourt,
  manualFindings: [
    "Pavilion and adjoining diagonal public path/southern lawn now modeled; checked against DOP20.",
    "Northern service-aisle candidates project onto retained roofs, not visible roads. Do not count these as exposed road gaps.",
    "The northern strip near X158/Z-120 now has authored lawn/worn-soil cover, registered formal footpaths and a parking-edge throat. Separate DOP20 edge/coverage proof is in outputs/northern-strip-audit. Canopy-hidden edges remain interpreted.",
    "Western residential forecourt candidate is inside existing authored paving, despite its grey appearance.",
    "Reviewed flyby and departure snapshots show modeled campus ground/paths and completed residential frontage; no additional major road gap identified in those snapshots.",
  ],
  limitations:
    "Sampled human visual review plus source-building occlusion tests, not an automatic declaration that every pixel/every frame has authored ground. Trees/fixtures are not included in the conservative building-only occlusion rays. See AERIAL_SURFACE_REVIEW.md.",
};
writeFileSync(
  join(out, "inventory.json"),
  JSON.stringify(report, null, 2) + "\n",
);
meshes.forEach((m) => m.geometry.dispose());
material.dispose();
console.log(
  `Wrote ${rows.length} projected candidate checks and manual review inventory to outputs/aerial-surface-audit/inventory.json`,
);
