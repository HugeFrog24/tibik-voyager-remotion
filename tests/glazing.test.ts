import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BoxGeometry, DoubleSide, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Raycaster, Vector3 } from "three";
import { GLASS_MATERIAL, VEHICLE_GLASS_MATERIAL } from "../src/neighborhood/glassMaterials.ts";
import { glazingPanelGeometry } from "../src/neighborhood/glazingGeometry.ts";
import { TRANSIT_WINDSHIELD, transitBodyGeometry, transitCabSide, transitPassengerDoor, transitRearWindow } from "../src/neighborhood/fordTransitGeometry.ts";
import { transitPlacement } from "../src/neighborhood/fordTransitLayout.ts";
import { SCHOOL_CLERESTORIES, SCHOOL_BUILDING_ID } from "../src/neighborhood/schoolRoofLayout.ts";
import { facadePanel, isDetailedCourtyardTriangle } from "../src/neighborhood/schoolCourtyardLayout.ts";
import { schoolNorthLayout } from "../src/neighborhood/schoolNorthLayout.ts";
import type { NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";

const data: NeighborhoodData = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/scene.json", import.meta.url), "utf8"));
const opaque = new MeshBasicMaterial({ side: DoubleSide });
const mesh = (geometry: Mesh["geometry"]) => { const m = new Mesh(geometry, opaque); m.updateMatrixWorld(); return m; };

test("architectural and vehicle panes use dielectric transmission with reflection retained from either side", () => {
  for (const parameters of [GLASS_MATERIAL, VEHICLE_GLASS_MATERIAL]) {
    const material = new MeshPhysicalMaterial(parameters);
    assert.equal(material.metalness, 0); assert.equal(material.transmission, 1);
    assert.equal(material.opacity, 1); assert.equal(material.transparent, false);
    assert.equal(material.side, DoubleSide); assert.ok(material.ior > 1.4 && material.ior < 1.6);
    assert.ok(material.thickness > 0 && material.thickness < .01);
    // Fresnel normal-incidence reflection of ordinary glass is about four percent.
    assert.ok(((material.ior - 1) / (material.ior + 1)) ** 2 > .04);
    material.dispose();
  }
});

test("all seven van panes have holes through backing body metal and door seals", () => {
  const placement = transitPlacement(data), body = mesh(transitBodyGeometry(placement.frontAxle, placement.rearAxle));
  const door = transitPassengerDoor();
  const trim = [glazingPanelGeometry(door.skin, [door.glass]), glazingPanelGeometry(door.gasket, [door.glass]),
    glazingPanelGeometry(door.rearGasket, [door.rearGlass]), ...[-1, 1].map(s => glazingPanelGeometry(transitRearWindow(s, .025), [transitRearWindow(s)]))].map(mesh);
  const panes = [TRANSIT_WINDSHIELD, transitCabSide(-1), transitCabSide(1), door.glass, door.rearGlass, transitRearWindow(-1), transitRearWindow(1)];
  panes.forEach((points, index) => {
    const corners = points.map(p => new Vector3(...p)), center = corners.reduce((a, p) => a.add(p), new Vector3()).divideScalar(points.length);
    const normal = corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).normalize();
    for (const corner of corners) {
      const sample = center.clone().lerp(corner, .8);
      const ray = new Raycaster(sample.clone().addScaledVector(normal, .4), normal.clone().negate(), 0, .8);
      assert.equal(ray.intersectObjects([body, ...trim]).length, 0, `opaque backing at pane ${index}`);
    }
  });
  // Metal remains between rear panes and below their sills.
  for (const [x, y] of [[0, 1.7], [.47, 1.1]]) assert.ok(new Raycaster(new Vector3(x, y, 2.9), new Vector3(0, 0, -1), 0, .7).intersectObject(body).length);
  [body, ...trim].forEach(m => m.geometry.dispose());
});

test("north entrance upper panes clear the solid frame while lower door panels remain", () => {
  const layout = schoolNorthLayout(), panes = layout.glass.filter(b => b.position[2] === 1.35);
  assert.equal(panes.length, 3);
  const frames = layout.frames.map(b => { const m = mesh(new BoxGeometry(...b.scale)); m.position.set(...b.position); m.updateMatrixWorld(); return m; });
  for (const pane of panes) {
    const [x, y] = pane.position;
    assert.equal(new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, 1), 0, .6).intersectObjects(frames).length, 0);
    assert.ok(new Raycaster(new Vector3(x, y - 1, 1), new Vector3(0, 0, 1), 0, .6).intersectObjects(frames).length);
  }
  frames.forEach(m => m.geometry.dispose());
});

test("the marked southern roof step is blank; only the two other clerestories remain glazed", () => {
  assert.deepEqual(data.schoolRoofStepFacades.map(p => [p.sourceWallIndex, p.glazed]), [[47, true], [74, false], [94, true]]);
  assert.equal(SCHOOL_CLERESTORIES.length, 2);
  const source = data.buildings.find(b => b.id === SCHOOL_BUILDING_ID)!.walls;
  const panels = data.schoolRoofStepFacades.map(facadePanel);
  const expected = panels.flatMap(p => p.source.sourceTriangleOffsets);
  const matched = [];
  for (let offset = 0; offset < source.length; offset += 9) if (isDetailedCourtyardTriangle(source, offset, panels)) matched.push(offset);
  assert.deepEqual(matched, expected.sort((a, b) => a - b));
  assert.equal(matched.length, 6);
});
