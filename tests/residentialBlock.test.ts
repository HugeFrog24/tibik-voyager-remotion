import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from "three";
import { neighborhoodCamera, terrainSurfaceHeight, type NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { insideCourtyardPolygon } from "../src/neighborhood/schoolCourtyardLayout.ts";
import { RESIDENTIAL_IDS, residentialPanels, residentialPoint, residentialRetainedWalls, residentialTowers, residentialWallGeometry } from "../src/neighborhood/residentialLayout.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));
const panels = residentialPanels(data), towers = residentialTowers(panels);

test("the row keeps its eight measured triangular stair projections and five window rows over basement vents", () => {
  assert.equal(panels.length, 31);
  assert.equal(panels.filter(p => p.source.profile === "glass-stair").length, 16);
  assert.equal(towers.length, 8);
  assert.equal(new Set(panels.map(p => p.source.buildingId)).size, 7);
  const entrance = towers.find(t => t.address)!;
  assert.ok(Math.hypot(entrance.apex[0] - 163.528, entrance.apex[1] - 71.766) < 0.006);
  assert.ok(Math.abs(entrance.width - 2.55) < 0.01);
  assert.equal(entrance.address, "Zscherbener Str. 3");
  for (const p of panels) {
    assert.ok(p.normal.z < -0.5);
    if (p.source.profile === "north") {
      assert.equal(new Set(p.openings.filter(o => o.kind === "window").map(o => o.row)).size, 5);
      assert.ok(p.openings.some(o => o.kind === "vent"));
      assert.ok(p.openings.filter(o => o.kind === "window").every(o => o.panes === 2 || o.panes === 3));
    }
    for (const o of p.openings) {
      assert.ok(o.width > 0 && o.height > 0);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) assert.ok(insideCourtyardPolygon(
        o.x + sx * o.width / 2, o.y + sy * o.height / 2, p.polygon));
    }
  }
});

test("exact source masks and extruded wall/foundation holes leave all new windows, vents and stair glazing clear", () => {
  const source = data.buildings.filter(b => RESIDENTIAL_IDS.includes(b.id)).flatMap(b => b.walls);
  const removed = new Set(panels.flatMap(p => p.source.sourceTriangleOffsets.map(i => `${p.source.buildingId}:${i}`)));
  const positions = residentialRetainedWalls(data, panels);
  assert.equal(positions.length, source.length - removed.size * 9);
  const retained = new BufferGeometry(); retained.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const material = new MeshBasicMaterial({ side: DoubleSide }), mesh = new Mesh(retained, material); mesh.updateMatrixWorld();
  for (const p of panels) {
    const b = data.buildings.find(b => b.id === p.source.buildingId)!;
    for (const offset of p.source.sourceTriangleOffsets) for (let j = 0; j < 9; j += 3)
      assert.ok(Math.abs(new Vector3(...b.walls.slice(offset + j, offset + j + 3) as [number, number, number]).sub(p.origin).dot(p.normal)) < 0.006);
    const { wall, base } = residentialWallGeometry(p), meshes = [wall, ...(base ? [base] : [])].map(g => {
      const m = new Mesh(g, material); m.position.copy(p.origin);
      m.quaternion.copy(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(p.tangent, new Vector3(0, 1, 0), p.normal)));
      m.updateMatrixWorld(); return m;
    });
    for (const o of p.openings) {
      const ray = new Raycaster(residentialPoint(p, o.x, o.y, 0.1), p.normal.clone().negate(), 0, 0.35);
      assert.equal(ray.intersectObjects([mesh, ...meshes]).length, 0, `opaque infill at ${p.source.buildingId}:${p.source.sourceWallIndex} ${o.kind}`);
    }
    if (p.source.profile === "north") {
      const o = p.openings.find(o => o.kind === "window")!;
      const ray = new Raycaster(residentialPoint(p, o.x, o.y + o.height / 2 + 0.4, 0.1), p.normal.clone().negate(), 0, 0.35);
      assert.ok(ray.intersectObjects(meshes).length > 0, "wall between rows must remain solid");
    }
    wall.dispose(); base?.dispose();
  }
  retained.dispose(); material.dispose();
});

test("residential inspection cameras clear terrain/buildings and keep their facade targets in frame", () => {
  const views = [
    { view: neighborhoodCamera(0, 179, 27, 108, false, [112, 15.5, 77]), fov: 40, targets: panels },
    { view: neighborhoodCamera(0, 175, 11.2, 24.5, false, [163.5, 16.5, 72.8]), fov: 50,
      targets: panels.filter(p => p.source.buildingId === "DEST_DESTLIKA0000SG1v" && p.source.profile === "glass-stair") },
  ];
  const allWalls = data.buildings.filter(b => !RESIDENTIAL_IDS.includes(b.id)).flatMap(b => b.walls);
  const geometry = new BufferGeometry(); geometry.setAttribute("position", new Float32BufferAttribute([...allWalls, ...residentialRetainedWalls(data, panels)], 3));
  const material = new MeshBasicMaterial({ side: DoubleSide }), obstacles = new Mesh(geometry, material); obstacles.updateMatrixWorld();
  for (const { view, fov, targets } of views) {
    const [x, y, z] = view.position;
    assert.ok(y > terrainSurfaceHeight(data, x, z) + 1.5);
    for (const b of data.buildings) {
      const ys = b.walls.filter((_, n) => n % 3 === 1);
      assert.equal(x > b.bounds[0] - 0.4 && x < b.bounds[2] + 0.4 && z > b.bounds[1] - 0.4 && z < b.bounds[3] + 0.4
        && y > Math.min(...ys) - 0.4 && y < Math.max(...ys) + 0.4, false, `camera overlaps ${b.id}`);
    }
    const camera = new PerspectiveCamera(fov, 1920 / 1080, 1, 3000); camera.position.set(...view.position); camera.lookAt(...view.target); camera.updateMatrixWorld();
    for (const p of targets) {
      for (const point of p.source.points) {
        const ndc = new Vector3(...point).project(camera);
        assert.ok(Math.abs(ndc.x) < 0.95 && Math.abs(ndc.y) < 0.95 && ndc.z < 1, `cropped residential face: ${ndc.toArray()}`);
      }
      const target = residentialPoint(p, (p.bounds.left + p.bounds.right) / 2, (p.bounds.bottom + p.bounds.top) / 2, 0.1);
      const origin = new Vector3(...view.position);
      assert.equal(new Raycaster(origin, target.clone().sub(origin).normalize(), 0, origin.distanceTo(target) - 0.1).intersectObject(obstacles).length, 0,
        `neighbor hides facade ${p.source.buildingId}:${p.source.sourceWallIndex}`);
    }
  }
  geometry.dispose(); material.dispose();
});
