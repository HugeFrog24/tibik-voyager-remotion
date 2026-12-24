import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Triangle,
  Vector3,
} from "three";
import {
  neighborhoodCamera,
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import {
  hallwayCameraClearance,
  hallwayWorld,
  NORTH_HALLWAY,
  northHallwayCamera,
  northHallwayLayout,
} from "../src/neighborhood/northHallwayLayout.ts";
import {
  isDetailedNorthTriangle,
  SCHOOL_NORTH,
  toSchoolNorthLocal,
} from "../src/neighborhood/schoolNorthLayout.ts";
import {
  aulaTerraceLayout,
  westEntrance,
  westPanelPoint,
  westPanels,
} from "../src/neighborhood/schoolWestLayout.ts";
import {
  southEntrances,
  southPanels,
} from "../src/neighborhood/schoolSouthLayout.ts";
import { schoolEntranceDetails } from "../src/neighborhood/schoolEntranceLayout.ts";
import {
  facadeBaseSegments,
  courtyardPanels,
} from "../src/neighborhood/schoolCourtyardLayout.ts";
import { aulaRegistration } from "../src/neighborhood/aulaLayout.ts";
import { aulaShellWallRemainder } from "../src/neighborhood/aulaShellOpening.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const school = data.buildings.find((b) => b.id === "DEST_DESTLIKA0000SG35")!;

const sourceMesh = (positions: number[]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
  mesh.updateMatrixWorld();
  return mesh;
};

test("the entrance-level corridor fits under the original school roof and connects to the existing window row", () => {
  const h = NORTH_HALLWAY,
    roof = sourceMesh(school.roofs),
    ground = sourceMesh(school.ground);
  assert.equal(h.floor, SCHOOL_NORTH.stairRise);
  assert.ok(Math.abs(hallwayWorld([0, 0, 0]).y - 10.367) < 0.001);
  const ray = new Raycaster();
  for (let x = h.start + 0.2; x < h.end; x += 0.5) {
    for (const z of [h.north + 0.1, h.guideZ, h.south - 0.1]) {
      const p = hallwayWorld([x, h.eyeHeight, z]);
      ray.set(p, new Vector3(0, 1, 0));
      const up = ray.intersectObject(roof)[0];
      assert.ok(
        up && up.point.y > hallwayWorld([x, h.height + 0.1, z]).y,
        `ceiling leaves source roof at ${x}, ${z}`,
      );
      ray.set(p, new Vector3(0, -1, 0));
      const down = ray.intersectObject(ground)[0];
      assert.ok(
        down && down.point.y < hallwayWorld([x, -0.1, z]).y,
        `corridor leaves source footprint at ${x}, ${z}`,
      );
    }
  }
  const panels = courtyardPanels(data.schoolCourtyardFacades, data).filter(
    (p) => [118, 121].includes(p.source.sourceWallIndex),
  );
  const panes = panels
    .flatMap((p) => p.openings)
    .filter((o) => Math.abs(o.y - hallwayWorld([0, 1.55, 0]).y) < 1e-8);
  assert.equal(panes.length, 8);
  assert.ok(
    panels.every((p) => p.normal.z > 0.99),
    "north hallway glazing faces the SOUTH courtyards, never the street side",
  );
  for (const pane of panes) {
    const bottom = pane.y - pane.height / 2 - hallwayWorld([0, 0, 0]).y;
    const top = pane.y + pane.height / 2 - hallwayWorld([0, 0, 0]).y;
    assert.ok(
      bottom > 0 && top < h.height,
      "exterior opening must fit the occupied floor",
    );
  }
  for (const mesh of [roof, ground]) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test("the entire hallway camera route clears the interior and retained source surfaces by 15 cm", () => {
  const layout = northHallwayLayout(),
    source: Triangle[] = [];
  const registration = aulaRegistration(data);
  for (let i = 0; i < school.walls.length; i += 9) {
    if (!isDetailedNorthTriangle(school.walls, i)) {
      const positions = aulaShellWallRemainder(school.walls, i, registration);
      for (let j = 0; j < positions.length; j += 9)
        source.push(
          new Triangle(
            new Vector3(...positions.slice(j, j + 3)),
            new Vector3(...positions.slice(j + 3, j + 6)),
            new Vector3(...positions.slice(j + 6, j + 9)),
          ),
        );
    }
  }
  const closest = new Vector3();
  for (let frame = 0; frame < 720; frame++) {
    const view = northHallwayCamera(frame / 30),
      facadeLocal = toSchoolNorthLocal(...view.position);
    const local = [
      facadeLocal[0],
      facadeLocal[1] - NORTH_HALLWAY.floor,
      facadeLocal[2],
    ];
    assert.ok(
      hallwayCameraClearance(local, layout.collisions, 0.15),
      `interior collision at ${frame}`,
    );
    const p = new Vector3(...view.position);
    for (const triangle of source) {
      assert.ok(
        triangle.closestPointToPoint(p, closest).distanceTo(p) > 0.15,
        `retained wall collision at ${frame}`,
      );
    }
  }
  // Exercise the guard with a rotated leaf, not just clear route points.
  const leaf = layout.glass[0];
  assert.equal(hallwayCameraClearance(leaf.position, [leaf]), false);
});

test("the Aula stairs leave the south side near the marked outer corner, with no front stair or railing gap", () => {
  const panel = westPanels(data).find((p) => p.source.profile === "aula")!;
  const layout = aulaTerraceLayout(panel, data);
  const { left, right } = panel.bounds;
  // Every object projecting beyond the deck must be in the corrected south-side flight.
  const stairs = layout.boxes.filter(
    (b) => b.position[0] - b.scale[0] / 2 > right + 0.1,
  );
  assert.ok(stairs.length >= 12);
  for (const box of stairs) {
    assert.ok(box.position[2] + box.scale[2] / 2 < layout.depth);
    const world = westPanelPoint(panel, ...box.position);
    const edge = westPanelPoint(panel, right, box.position[1], box.position[2]);
    assert.ok(world.z > edge.z, "flight must move geographically south");
  }
  const frontRails = layout.rails.filter(
    (r) =>
      Math.abs(r.a[2] - layout.depth - 0.015) < 0.001 &&
      Math.abs(r.b[2] - layout.depth - 0.015) < 0.001 &&
      Math.abs(r.a[1] - r.b[1]) < 0.001,
  );
  assert.equal(frontRails.length, 2);
  assert.ok(
    frontRails.every((r) => r.a[0] < left && r.b[0] > right),
    "front rails must span the full deck",
  );
  assert.ok(
    layout.boxes.every(
      (b) => b.position[2] + b.scale[2] / 2 < layout.depth + 0.1,
    ),
    "no stair may project from the west/front edge",
  );
  const foot = westPanelPoint(
    panel,
    layout.stairStartU + layout.stairRun,
    0,
    layout.stairCenterOut,
  );
  assert.ok(
    Number.isFinite(foot.x) &&
      layout.stairRise > 0.08 &&
      layout.stairRise < 0.25,
  );
  const view = neighborhoodCamera(0, -88.4, 49, 65, false, [0, 12.5, -1]);
  const camera = new PerspectiveCamera(40, 1920 / 1080, 1, 3000);
  camera.position.set(...view.position);
  camera.lookAt(...view.target);
  camera.updateMatrixWorld();
  const middle = westPanelPoint(
    panel,
    layout.stairStartU + layout.stairRun / 2,
    layout.floor - (layout.stairRise * layout.stairSteps) / 2,
    layout.stairCenterOut,
  ).project(camera);
  // User's 510,426.67,62.67,42 region, converted from the 845x889 Studio view to composition NDC.
  assert.ok(
    middle.x > -0.005 &&
      middle.x < 0.188 &&
      middle.y < -0.442 &&
      middle.y > -0.672,
    `stairs depart from marked corner: ${middle.toArray()}`,
  );
});

test("all west and south entrance approaches remain at grade with no pad, sill or foundation crossing the doorway", () => {
  const west = westPanels(data).find((p) => p.source.profile === "link-entry")!;
  const south = southPanels(data).find(
    (p) => p.source.profile === "teaching-front",
  )!;
  for (const [panel, entries] of [
    [west, [westEntrance(west, data)]],
    [south, southEntrances(south, data)],
  ] as const) {
    for (const entry of entries) {
      const p = panel.origin
        .clone()
        .addScaledVector(panel.tangent, entry.center)
        .addScaledVector(panel.normal, -entry.recess);
      assert.ok(
        Math.abs(entry.floor - terrainSurfaceHeight(data, p.x, p.z)) < 0.005,
        "door must meet paving without a riser",
      );
      const opening = panel.openings.find(
        (o) =>
          Math.abs(o.x - entry.center) < 0.001 && o.height === entry.height,
      )!;
      assert.ok(opening && opening.omitBottomFrame && opening.sill === false);
      for (const [left, right] of facadeBaseSegments(panel)) {
        assert.ok(
          right <= entry.center - entry.width / 2 ||
            left >= entry.center + entry.width / 2,
          "foundation band obstructs entrance at floor height",
        );
      }
      const details = schoolEntranceDetails(entry);
      assert.ok(
        details.every((b) => b.position[2] + b.scale[2] / 2 < 0.02),
        "no raised pad may project into the approach",
      );
      const threshold = details.find(
        (b) => b.scale[1] < 0.01 && b.scale[0] === entry.width,
      )!;
      assert.ok(
        threshold.position[1] + threshold.scale[1] / 2 <= entry.floor + 0.005,
      );
    }
  }
});
