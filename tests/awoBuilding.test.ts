import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { neighborhoodCamera, terrainSurfaceHeight, type NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { insideCourtyardPolygon } from "../src/neighborhood/schoolCourtyardLayout.ts";
import { AWO_BUILDING_IDS, awoCladding, awoEntrance, awoPanels, awoPoint, awoRetainedWalls, UTILITY_SHED_ID } from "../src/neighborhood/awoLayout.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));
const panels = awoPanels(data);

test("AWO refinements replace only the matched source walls and leave real recessed openings unobstructed", () => {
  assert.equal(panels.length, 49);
  const allWalls = data.buildings.filter(b => AWO_BUILDING_IDS.includes(b.id)).flatMap(b => b.walls);
  const removed = new Set(panels.flatMap(p => p.source.sourceTriangleOffsets.map(i => `${p.source.buildingId}:${i}`)));
  const retained = awoRetainedWalls(data, panels);
  assert.equal(retained.length, allWalls.length - removed.size * 9);
  const geometry = new BufferGeometry(); geometry.setAttribute("position", new Float32BufferAttribute(retained, 3));
  const material = new MeshBasicMaterial({ side: DoubleSide }), mesh = new Mesh(geometry, material);
  mesh.updateMatrixWorld();
  for (const panel of panels) {
    const source = data.buildings.find(b => b.id === panel.source.buildingId)!;
    for (const offset of panel.source.sourceTriangleOffsets) for (let j = 0; j < 9; j += 3) {
      const point = new Vector3(source.walls[offset + j], source.walls[offset + j + 1], source.walls[offset + j + 2]);
      assert.ok(Math.abs(point.sub(panel.origin).dot(panel.normal)) < 0.006, "mask points must lie on the source plane");
    }
    for (const opening of panel.openings) {
      const origin = awoPoint(panel, opening.x, opening.y, 0.06);
      const ray = new Raycaster(origin, panel.normal.clone().negate(), 0, 0.18);
      assert.equal(ray.intersectObject(mesh).length, 0, `source infill hides AWO ${panel.source.sourceWallIndex} window`);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) assert.ok(insideCourtyardPolygon(
        opening.x + sx * opening.width / 2, opening.y + sy * opening.height / 2, panel.polygon));
    }
  }
  geometry.dispose(); material.dispose();
});

test("green paneling respects window cutouts and the facade has three rows with mixed single and paired lights", () => {
  const greens = panels.filter(p => p.source.profile === "green-curve");
  assert.ok(greens.some(p => p.openings.some(o => o.panes === 1)));
  assert.ok(greens.some(p => p.openings.some(o => o.panes === 2)));
  assert.ok(greens.some(p => p.openings.some(o => o.tall)));
  for (const panel of greens) {
    const ordinary = panel.openings.filter(o => !o.tall);
    if (ordinary.length) assert.equal(new Set(ordinary.map(o => o.y.toFixed(2))).size, 3);
    for (const tile of awoCladding(panel)) {
      assert.ok(tile.right > tile.left && tile.top > tile.bottom);
      for (const opening of panel.openings) {
        const overlapX = Math.min(tile.right, opening.x + opening.width / 2) - Math.max(tile.left, opening.x - opening.width / 2);
        const overlapY = Math.min(tile.top, opening.y + opening.height / 2) - Math.max(tile.bottom, opening.y - opening.height / 2);
        assert.ok(overlapX < 1e-8 || overlapY < 1e-8, "cladding must not bridge the recessed glazing");
      }
    }
  }
});

test("the AWO entrance aligns with the low foyer and the inspection cameras clear neighboring buildings", () => {
  const panel = panels.find(p => p.source.profile === "pavilion" && p.source.sourceWallIndex === 116)!;
  const entry = awoEntrance(panel, data), door = panel.openings.find(o => o.door)!;
  assert.ok(door);
  assert.ok(entry.floor + entry.height < panel.bounds.top - 0.1);
  assert.equal(door.y - door.height / 2, entry.floor);
  const center = awoPoint(panel, entry.center, entry.floor);
  assert.ok(center.z > 111 && center.z < 116 && center.x < -22, "door must be at the green-wing end of the foyer");
  const views = [
    neighborhoodCamera(0, -88, 34, 94, false, [-11, 12.5, 101]),
    neighborhoodCamera(0, -84, 13.2, 45, false, [-14, 14.3, 88.5]),
    neighborhoodCamera(0, -102, 13.5, 43, false, [-24, 11.6, 116.5]),
  ];
  for (const [i, view] of views.entries()) {
    const [x, y, z] = view.position;
    assert.ok(y > terrainSurfaceHeight(data, x, z) + 1.5);
    for (const b of data.buildings) {
      const ys = b.walls.filter((_, n) => n % 3 === 1);
      assert.equal(x > b.bounds[0] - 0.4 && x < b.bounds[2] + 0.4 && z > b.bounds[1] - 0.4 && z < b.bounds[3] + 0.4
        && y > Math.min(...ys) - 0.4 && y < Math.max(...ys) + 0.4, false, `camera ${i} overlaps ${b.id}`);
    }
    if (i < 2) {
      const camera = new PerspectiveCamera(i === 1 ? 46 : 40, 1920 / 1080, 1, 3000); camera.position.set(...view.position); camera.lookAt(...view.target); camera.updateMatrixWorld();
      const visiblePanels = panels.filter(p => p.source.profile === "green-curve");
      for (const p of visiblePanels.flatMap(p => p.source.points)) {
        const ndc = new Vector3(...p).project(camera);
        assert.ok(Math.abs(ndc.x) < 0.95 && Math.abs(ndc.y) < 0.95 && ndc.z < 1, `AWO cropped in view ${i}: ${ndc.toArray()}`);
      }
    }
  }
  const shed = data.buildings.find(b => b.id === UTILITY_SHED_ID)!;
  assert.ok(shed.bounds[0] < -47 && shed.bounds[1] > 38 && shed.height < 3, "timber treatment must target the marked small shed");
});
