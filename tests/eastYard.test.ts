import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import { terrainSurfaceHeight, type NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { schoolEastYardLayout } from "../src/neighborhood/schoolEastYardLayout.ts";
import { eastConnectorEntrance, eastPanels } from "../src/neighborhood/schoolEastLayout.ts";
import { pointInGroundPolygon } from "../src/neighborhood/schoolWestGroundsLayout.ts";
import type { GroundPoint } from "../src/neighborhood/sceneTypes.ts";
import { schoolCirculationLayout } from "../src/neighborhood/schoolCirculationLayout.ts";
import { SCHOOL_PATH_THEME } from "../src/neighborhood/schoolPathTheme.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));
const yard = schoolEastYardLayout(data);
const panel = eastPanels(data).find(p => p.source.profile === "link-south")!;
const entry = eastConnectorEntrance(panel, data);
const area = (polygon: GroundPoint[]) => Math.abs(polygon.reduce((sum, p, i) => {
  const q = polygon[(i + 1) % polygon.length];
  return sum + p[0] * q[1] - q[0] * p[1];
}, 0)) / 2;

test("east hardstanding fills the marked recess, joins the path and preserves aerial lawn bays", () => {
  for (const p of [[40, 8], [41, 16], [50, 11], [53.45, 11]] as GroundPoint[])
    assert.ok(pointInGroundPolygon(...p, yard.polygon), "missing observed hardstanding or east-path connection");
  for (const p of [[48, 16], [50, 22], [53, 8], [53, 15]] as GroundPoint[])
    assert.equal(pointInGroundPolygon(...p, yard.polygon), false, "paving replaces an aerial grass pocket");
  const x = panel.origin.x + panel.tangent.x * entry.center - panel.normal.x * .1;
  const z = panel.origin.z + panel.tangent.z * entry.center - panel.normal.z * .1;
  assert.ok(pointInGroundPolygon(x, z, yard.field), "paving stops short of the recessed doorway");
  assert.ok(Math.max(...yard.polygon.map(p => p[0])) <= 53.5, "paving overlaps the existing east frontage path");
  const mouth = schoolCirculationLayout(data).patches.filter(p => pointInGroundPolygon(53.6, 11, p.polygon));
  assert.equal(mouth.length, 1, "east-path join contains a gap or duplicate paving");
  assert.equal(mouth[0].color, SCHOOL_PATH_THEME.center, "brick border crosses the connecting pavement");
  assert.ok(Math.abs(yard.patches.reduce((sum, p) => sum + area(p.polygon), 0) - area(yard.polygon)) < 1e-8, "field and border must partition the footprint");
});

test("east-yard tiles follow the real terrain and enter the source building only at the door recess", () => {
  const ground: GroundPoint[][] = [];
  for (const building of data.buildings) for (let i = 0; i < building.ground.length; i += 9) {
    const triangle = [0, 3, 6].map(j => [building.ground[i + j], building.ground[i + j + 2]] as GroundPoint);
    if (triangle.some(p => p[0] > 35 && p[0] < 55 && p[1] > 5 && p[1] < 20)) ground.push(triangle);
  }
  const geometry = groundSurfaceGeometry(data, yard.patches, .003);
  try {
    const positions = geometry.getAttribute("position");
    assert.ok(positions.count > 1000);
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      assert.ok(Math.abs(y - terrainSurfaceHeight(data, x, z) - .003) < 3e-6, "tile floats or sinks into the DGM triangles");
      // Avoid floating-point ambiguity on the source wall boundary.
      if (i % 3 || !ground.some(p => pointInGroundPolygon(x, z, p))) continue;
      const dx = x - panel.origin.x, dz = z - panel.origin.z;
      const u = dx * panel.tangent.x + dz * panel.tangent.z;
      const out = dx * panel.normal.x + dz * panel.normal.z;
      assert.ok(Math.abs(u - entry.center) <= 1.421 && out >= -entry.recess - 1e-5 && out <= .001, "paving enters a closed source building");
    }
  } finally { geometry.dispose(); }
});
