import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { neighborhoodCamera, terrainHeight, type NeighborhoodData } from "../src/neighborhood/neighborhoodData.ts";
import { isDetailedNorthTriangle, SCHOOL_NORTH, schoolNorthLayout, toSchoolNorthLocal } from "../src/neighborhood/schoolNorthLayout.ts";

const root = new URL("../public/neighborhood/halle-oebisfelder/", import.meta.url);
const data: NeighborhoodData = JSON.parse(readFileSync(new URL("scene.json", root), "utf8"));

test("Halle assets are local, intact and retain source attribution", () => {
  const manifest = JSON.parse(readFileSync(new URL("sources.json", root), "utf8"));
  for (const [file, info] of Object.entries(manifest.files) as [string, { bytes: number; sha256: string }][]) {
    const bytes = readFileSync(new URL(file, root));
    assert.equal(bytes.length, info.bytes, file);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), info.sha256, file);
  }
  assert.match(manifest.stateAttribution, /LVermGeo/);
  assert.match(manifest.osmAttribution, /OpenStreetMap/);
  assert.equal(manifest.noStandardBuildingDimensionsUsed, true);
  assert.equal(manifest.noStandardDimensionsUsed, false);
  assert.deepEqual(manifest.standardDimensionExceptions,["zebra crossing signs and markings"]);
});

test("metric terrain and source roofs share the registered school location", () => {
  assert.equal(data.sizeMeters, 500);
  assert.equal(data.crs, "EPSG:25832");
  assert.ok(Math.abs(data.center.easting - 702594.146) < 0.01);
  assert.ok(Math.abs(data.center.northing - 5706587.107) < 0.01);
  assert.equal(data.terrain.heights.length, (data.terrain.divisions + 1) ** 2);
  assert.ok(data.terrain.heights.every(Number.isFinite));
  assert.ok(Math.abs(Math.min(...data.terrain.heights) + data.baseElevation - 75.96) < 0.15);
  const school = data.buildings.find((b) => b.id === "DEST_DESTLIKA0000SG35");
  assert.ok(school);
  assert.ok(school.bounds[0] < 0 && school.bounds[2] > 0);
  assert.ok(school.bounds[1] < 0 && school.bounds[3] > 0);
  assert.ok(school.walls.length > 0 && school.roofs.length > 0);
  const ground = terrainHeight(data, 0, 0);
  assert.ok(ground > 5 && ground < 12);
  for (const b of data.buildings) {
    for (const positions of [b.walls, b.roofs, b.ground]) {
      assert.equal(positions.length % 9, 0, b.id);
      assert.ok(positions.every(Number.isFinite), b.id);
    }
  }
});

test("the neighborhood orbit clears all geometry and keeps the full crop inside frame", () => {
  const top = Math.max(...data.buildings.flatMap((b) => [...b.walls, ...b.roofs].filter((_, i) => i % 3 === 1)));
  for (let frame = 0; frame < 720; frame += 12) {
    const view = neighborhoodCamera(frame / 30, -38, 390, 750, true);
    assert.ok(view.position[1] > top + 20);
    assert.ok(Math.hypot(view.position[0], view.position[2]) > data.sizeMeters / Math.sqrt(2) + 10);
    const camera = new PerspectiveCamera(40, 1920 / 1080, 1, 3000);
    camera.position.set(...view.position);
    camera.lookAt(...view.target);
    camera.updateMatrixWorld();
    for (let edge = 0; edge < 4; edge++) {
      for (let step = 0; step <= 20; step++) {
        const t = step / 20 * 500 - 250;
        const x = edge < 2 ? (edge === 0 ? -250 : 250) : t;
        const z = edge >= 2 ? (edge === 2 ? -250 : 250) : t;
        const p = new Vector3(x, terrainHeight(data, x, z), z).project(camera);
        assert.ok(Math.abs(p.x) < 0.92 && Math.abs(p.y) < 0.92 && p.z < 1, `frame ${frame}: ${p.toArray()}`);
      }
    }
  }
});

test("the north and entrance cameras face the facade from clear space", () => {
  const views = [
    neighborhoodCamera(0, 179, 14.2, 45, false, [9.03, 12.1, -27]),
    neighborhoodCamera(0, 179.5, 12.9, 25.5, false, [9.03, 12.4, -27.5]),
  ];
  for (const view of views) {
    const [x, y, z] = view.position;
    assert.ok(view.target[2] > z);
    assert.ok(y > terrainHeight(data, x, z) + 2);
    for (const b of data.buildings) {
      const ys = b.walls.filter((_, i) => i % 3 === 1);
      const [x0, z0, x1, z1] = b.bounds;
      const overlaps = x > x0 - 0.8 && x < x1 + 0.8 && z > z0 - 0.8 && z < z1 + 0.8
        && y > Math.min(...ys) - 0.8 && y < Math.max(...ys) + 0.8;
      assert.equal(overlaps, false, `camera overlaps ${b.id}`);
    }
    const local = toSchoolNorthLocal(x, y, z);
    const layout = schoolNorthLayout();
    for (const box of [...layout.walls, ...layout.frames, ...layout.glass, ...layout.details]) {
      assert.equal(local.every((p, i) => Math.abs(p - box.position[i]) < box.scale[i] / 2 + 0.8), false,
        "camera overlaps detailed facade geometry");
    }
  }
});

test("the source model cannot occlude the recessed entrance or mural from either facade camera", () => {
  const positions: number[] = [];
  for (const building of data.buildings) {
    for (let i = 0; i < building.walls.length; i += 9) {
      if (building.id !== "DEST_DESTLIKA0000SG35" || !isDetailedNorthTriangle(building.walls, i)) {
        positions.push(...building.walls.slice(i, i + 9));
      }
    }
    positions.push(...building.roofs);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const source = new Mesh(geometry, material);
  source.updateMatrixWorld();
  const views = [
    neighborhoodCamera(0, 179, 14.2, 45, false, [9.03, 12.1, -27]),
    neighborhoodCamera(0, 179.5, 12.9, 25.5, false, [9.03, 12.4, -27.5]),
  ];
  for (const view of views) {
    for (const point of [[0, 3.2, 1.35], [0, 6.15, -0.132]]) {
      const target = new Vector3(...point as [number, number, number]).applyAxisAngle(new Vector3(0, 1, 0), SCHOOL_NORTH.yaw)
        .add(new Vector3(...SCHOOL_NORTH.origin));
      const origin = new Vector3(...view.position);
      const ray = new Raycaster(origin, target.clone().sub(origin).normalize(), 0, origin.distanceTo(target) - 0.1);
      assert.equal(ray.intersectObject(source).length, 0, `source infill hides facade target ${point}`);
    }
  }
  geometry.dispose();
  material.dispose();
});

test("the surveyed north infill is removed where recessed openings replace it", () => {
  const school = data.buildings.find((b) => b.id === "DEST_DESTLIKA0000SG35")!;
  let removed = 0, retained = 0;
  for (let i = 0; i < school.walls.length; i += 9) {
    if (isDetailedNorthTriangle(school.walls, i)) removed++;
    else retained++;
  }
  assert.ok(removed >= 10 && removed < 50, `unexpected replaced surface count: ${removed}`);
  assert.ok(retained > removed, "courtyard and return walls must remain");
});

test("entrance geometry has a clear opening and a continuous climb to the doors", () => {
  const layout = schoolNorthLayout();
  assert.ok(SCHOOL_NORTH.windowRows[0].height < SCHOOL_NORTH.windowRows[1].height);
  assert.equal(SCHOOL_NORTH.muralWidth, 6.5);
  assert.equal(SCHOOL_NORTH.muralHeight, 3);
  assert.ok(SCHOOL_NORTH.muralWidth < SCHOOL_NORTH.portalWidth);
  for (const boxes of [layout.walls, layout.frames, layout.glass, layout.details]) {
    assert.ok(boxes.every((b) => b.position.every(Number.isFinite) && b.scale.every((v) => Number.isFinite(v) && v > 0)));
  }
  for (let i = 1; i < layout.steps.length; i++) {
    assert.ok(layout.steps[i].height > layout.steps[i - 1].height);
    assert.ok(layout.steps[i].front > layout.steps[i - 1].front);
    const gap = layout.steps[i].front - layout.steps[i - 1].front - SCHOOL_NORTH.treadDepth;
    assert.ok(Math.abs(gap) < 1e-8 || Math.abs(gap - SCHOOL_NORTH.midLanding) < 1e-8);
  }
  assert.ok(Math.abs(layout.steps.at(-1)!.height - SCHOOL_NORTH.stairRise) < 1e-8);
  // Front portal aperture at chest height must be empty; the door is recessed.
  const inBox = (x: number, y: number, z: number, b: typeof layout.walls[number]) =>
    b.position.every((p, i) => Math.abs([x, y, z][i] - p) < b.scale[i] / 2);
  assert.equal(layout.walls.some((b) => inBox(0, 3.2, 0.1, b)), false);
  assert.ok(layout.glass.some((b) => inBox(0, 3.2, 1.35, b)), "recessed central door glazing is present");
});
