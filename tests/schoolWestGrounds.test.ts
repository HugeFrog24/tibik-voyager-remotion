import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Vector3,
} from "three";
import {
  neighborhoodCamera,
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { groundSurfaceGeometry } from "../src/neighborhood/groundSurfaceGeometry.ts";
import {
  aerialGroundPoint,
  pointInGroundPolygon,
  WEST_GROUNDS_MATERIALS,
  WEST_SAND_AREAS,
  WEST_SHADE_SAIL,
  westPavingZones,
} from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {
  aulaTerraceLayout,
  westEntrance,
  westPanelPoint,
  westPanels,
} from "../src/neighborhood/schoolWestLayout.ts";
import { WEST_HEDGE, westGardenPlanters } from "../src/neighborhood/schoolWestGardenLayout.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);

test("the west paving follows the rendered terrain triangles and meets the doorway and terrace stair foot", () => {
  const zones = westPavingZones(),
    geometry = groundSurfaceGeometry(
      data,
      zones.map((z) => ({
        polygon: z.polygon,
        color: WEST_GROUNDS_MATERIALS[z.material].color,
        pitch: WEST_GROUNDS_MATERIALS[z.material].pitch,
        gap: WEST_GROUNDS_MATERIALS[z.material].gap,
        stagger: z.material !== "slab",
      })),
      0.003,
    );
  const bed = groundSurfaceGeometry(
    data,
    zones.map((z) => ({
      polygon: z.polygon,
      color: "#62675d",
      pitch: [2, 2],
      gap: 0,
    })),
    0.0007,
  );
  const p = geometry.getAttribute("position"),
    normal = geometry.getAttribute("normal");
  assert.ok(p.count > 10000);
  for (let i = 0; i < p.count; i++) {
    assert.ok(
      Math.abs(
        p.getY(i) - terrainSurfaceHeight(data, p.getX(i), p.getZ(i)) - 0.003,
      ) < 0.00001,
      "paving must follow DGM triangles without sinking",
    );
    assert.ok(normal.getY(i) > 0.9, "paving faces must point upward");
  }
  const material = new MeshBasicMaterial({ side: DoubleSide }),
    mesh = new Mesh(geometry, material),
    base = new Mesh(bed, material);
  mesh.updateMatrixWorld();
  base.updateMatrixWorld();
  const entryPanel = westPanels(data).find(
      (p) => p.source.profile === "link-entry",
    )!,
    entry = westEntrance(entryPanel, data);
  const door = westPanelPoint(entryPanel, entry.center, 0, -entry.recess),
    ray = new Raycaster(new Vector3(door.x, 30, door.z), new Vector3(0, -1, 0));
  const hits = ray.intersectObjects([mesh, base]);
  assert.ok(
    hits.length > 0,
    "paving must reach the actual recessed door plane",
  );
  assert.ok(
    Math.abs(hits[0].point.y - entry.floor) < 0.003,
    "no new riser at the doorway",
  );
  const aula = westPanels(data).find((p) => p.source.profile === "aula")!,
    stairs = aulaTerraceLayout(aula, data);
  const foot = westPanelPoint(
    aula,
    stairs.stairStartU + stairs.stairRun,
    0,
    stairs.stairCenterOut,
  );
  ray.set(new Vector3(foot.x, 30, foot.z), new Vector3(0, -1, 0));
  assert.ok(
    ray.intersectObjects([mesh, base]).length > 0,
    "the relocated stair must land on the paving",
  );
  geometry.dispose();
  bed.dispose();
  material.dispose();
});

test("the user-adjusted sand areas retain base registration, clear buildings and contain the shifted shade anchors", () => {
  const manifest = JSON.parse(readFileSync(new URL("../public/neighborhood/halle-oebisfelder/sources.json", import.meta.url), "utf8"));
  assert.deepEqual(manifest.westGroundsReconstruction.sandAerialPolygons, WEST_SAND_AREAS.map(area => area.aerialPixels));
  const south = WEST_SAND_AREAS.find((a) => a.shade)!;
  assert.deepEqual(manifest.westGroundsUserCorrections.southSandOffsetLocalXZ, south.offsetXZ);
  for (const area of WEST_SAND_AREAS) {
    area.polygon.forEach((point, i) => {
      const base = aerialGroundPoint(area.aerialPixels[i]);
      assert.deepEqual(point, [base[0] + area.offsetXZ[0], base[1] + area.offsetXZ[1]]);
    });
    for (const [x, z] of area.polygon)
      for (const b of data.buildings) {
        assert.equal(
          x > b.bounds[0] &&
            x < b.bounds[2] &&
            z > b.bounds[1] &&
            z < b.bounds[3],
          false,
          `sand area crosses ${b.id}`,
        );
      }
  }
  const distanceToEdge = (p: number[], a: number[], b: number[]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
  };
  const north = WEST_SAND_AREAS.find((a) => !a.shade)!;
  const gaps = [north, south].flatMap((area, i) => area.polygon.flatMap(point =>
    WEST_SAND_AREAS[1 - i].polygon.map((a, j, polygon) => distanceToEdge(point, a, polygon[(j + 1) % polygon.length]))));
  assert.ok(Math.min(...gaps) > 2.8, "the two sand borders need a visible grass gap");
  for (const [x, h, z] of WEST_SHADE_SAIL.anchors) {
    assert.ok(
      pointInGroundPolygon(x, z, south.polygon),
      "shade support must remain inside its registered sand area",
    );
    assert.ok(h > 2.7 && h < 4.2);
    assert.equal(
      westPavingZones().some((p) => pointInGroundPolygon(x, z, p.polygon)),
      false,
      "shade support cannot obstruct a path",
    );
  }
});

test("the grounds inspection camera keeps the complete sand areas, sail and paving inside frame", () => {
  const view = neighborhoodCamera(0, -100, 43, 74, false, [-29, 8.5, 6.5]),
    camera = new PerspectiveCamera(40, 1920 / 1080, 1, 3000);
  camera.position.set(...view.position);
  camera.lookAt(...view.target);
  camera.updateMatrixWorld();
  const points = [
    ...WEST_SAND_AREAS.flatMap((a) => a.polygon).map(
      ([x, z]) => new Vector3(x, terrainSurfaceHeight(data, x, z) + 0.2, z),
    ),
    ...westPavingZones()
      .flatMap((a) => a.polygon)
      .map(([x, z]) => new Vector3(x, terrainSurfaceHeight(data, x, z), z)),
    ...WEST_SHADE_SAIL.anchors.map(
      ([x, h, z]) => new Vector3(x, terrainSurfaceHeight(data, x, z) + h, z),
    ),
    ...westGardenPlanters(data).flatMap(bed => bed.corners.map(([x, z]) => new Vector3(x, bed.top + 0.3, z))),
    ...[WEST_HEDGE.start, WEST_HEDGE.end].flatMap(([x, z]) => [-1, 1].map(side =>
      new Vector3(x, terrainSurfaceHeight(data, x, z) + WEST_HEDGE.height, z + side * WEST_HEDGE.width / 2))),
  ];
  for (const point of points) {
    const ndc = point.project(camera);
    assert.ok(
      Math.abs(ndc.x) < 0.94 && Math.abs(ndc.y) < 0.94 && ndc.z < 1,
      `grounds cropped: ${ndc.toArray()}`,
    );
  }
});

test("the added garden routes connect while raised planting and hedge stay clear of paths", () => {
  const zones = westPavingZones();
  for (const [x, z] of [[-12, 8], [-15, 22], [-55, -12.5], [-61, -6], [-47.8, -6], [-40, 0.7], [-26, -10]])
    assert.ok(zones.some(zone => pointInGroundPolygon(x, z, zone.polygon)), `missing gray paving at ${x},${z}`);
  const beds = westGardenPlanters(data);
  const clearPoints = beds.flatMap(bed => bed.corners);
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    for (const side of [-1, 1]) clearPoints.push([
      WEST_HEDGE.start[0] + t * (WEST_HEDGE.end[0] - WEST_HEDGE.start[0]),
      WEST_HEDGE.start[1] + t * (WEST_HEDGE.end[1] - WEST_HEDGE.start[1]) + side * (WEST_HEDGE.width / 2 + 0.1),
    ]);
  }
  for (const [x, z] of clearPoints) {
    assert.equal(zones.some(zone => pointInGroundPolygon(x, z, zone.polygon)), false, `planting obstructs path at ${x},${z}`);
    assert.equal(WEST_SAND_AREAS.some(area => pointInGroundPolygon(x, z, area.polygon)), false, "planting crosses sand border");
    assert.equal(data.buildings.some(b => x > b.bounds[0] && x < b.bounds[2] && z > b.bounds[1] && z < b.bounds[3]), false, "planting crosses building");
  }
  for (const bed of beds) for (const box of [...bed.bricks, ...bed.backing, ...bed.caps])
    assert.ok(box.scale.every(size => size > 0) && box.position.every(Number.isFinite), "invalid planter brick or coping");
});
