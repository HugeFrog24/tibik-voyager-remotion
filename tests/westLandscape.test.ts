import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BufferGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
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
import { westLandscapeLayout } from "../src/neighborhood/westLandscapeLayout.ts";
import { plantedTreePose } from "../src/neighborhood/treeRootCorrections.ts";
import {
  planterPoint,
  WEST_PLANTERS,
} from "../src/neighborhood/schoolWestGardenLayout.ts";
import {
  pointInGroundPolygon,
  westPavingZones,
} from "../src/neighborhood/schoolWestGroundsLayout.ts";
import {
  TRANSIT_DIMENSIONS as D,
  TRANSIT_PARKING,
  transitPlacement,
  transitPoint,
} from "../src/neighborhood/fordTransitLayout.ts";
import {
  NEST_SWING,
  NEST_SWING_SANDBOX,
  COMPANION_SANDBOX,
  nestSwingLayout,
} from "../src/neighborhood/nestSwingLayout.ts";
import {
  TRANSIT_WINDSHIELD,
  transitBodyGeometry,
  transitCabSide,
  transitPassengerDoor,
} from "../src/neighborhood/fordTransitGeometry.ts";
import {
  APRON_SHRUB_BED,
  APRON_SHRUB_POLYGON,
  apronBedEastEdge,
} from "../src/neighborhood/apronGardenLayout.ts";

const data: NeighborhoodData = JSON.parse(
  readFileSync(
    new URL(
      "../public/neighborhood/halle-oebisfelder/scene.json",
      import.meta.url,
    ),
    "utf8",
  ),
);

test("the cab windshield and both side panes remain outside the rounded red body", () => {
  const placement = transitPlacement(data),
    geometry = transitBodyGeometry(placement.frontAxle, placement.rearAxle),
    material = new MeshBasicMaterial({ side: DoubleSide });
  const body = new Mesh(geometry, material);
  body.updateMatrixWorld();
  const panes = [
    {
      points: TRANSIT_WINDSHIELD,
      normal: new Vector3(0, 0.69, -0.724).normalize(),
    },
    ...[-1, 1].map((side) => ({
      points: transitCabSide(side),
      normal: new Vector3(side, 0, 0),
    })),
  ];
  for (const { points, normal } of panes)
    for (const u of [0.05, 0.25, 0.5, 0.75, 0.95])
      for (const v of [0.05, 0.25, 0.5, 0.75, 0.95]) {
        const bottom = new Vector3(...points[0]).lerp(
            new Vector3(...points[1]),
            u,
          ),
          top = new Vector3(...points[3]).lerp(new Vector3(...points[2]), u);
        const point = bottom.lerp(top, v),
          eye = point.clone().addScaledVector(normal, 0.5);
        assert.equal(
          new Raycaster(eye, normal.clone().negate(), 0, 0.51).intersectObject(
            body,
          ).length,
          0,
          "red body occludes cab glass",
        );
      }
  geometry.dispose();
  material.dispose();
});
test("the wide passenger-door glazing stays visible outside the red shell and its lower skin clears the rear wheel arch", () => {
  const placement = transitPlacement(data),
    bodyGeometry = transitBodyGeometry(placement.frontAxle, placement.rearAxle),
    material = new MeshBasicMaterial({ side: DoubleSide }),
    body = new Mesh(bodyGeometry, material),
    door = transitPassengerDoor();
  body.updateMatrixWorld();
  for (const pane of [door.glass, door.rearGlass])
    for (const y of [1.45, 1.7, 2.0])
      for (const t of [0.1, 0.5, 0.9]) {
        const z0 = Math.min(...pane.map((p) => p[2])),
          z1 = Math.max(...pane.map((p) => p[2]));
        const glass = new Vector3(pane[0][0], y, z0 + (z1 - z0) * t),
          eye = glass.clone().add(new Vector3(-0.5, 0, 0));
        assert.equal(
          new Raycaster(eye, new Vector3(1, 0, 0), 0, 0.51).intersectObject(
            body,
          ).length,
          0,
          "red body obscures the passenger window",
        );
      }
  for (let i = 0; i < door.skin.length; i++)
    for (const t of [0.1, 0.5, 0.9]) {
      const a = new Vector3(...door.skin[i]),
        b = new Vector3(...door.skin[(i + 1) % door.skin.length]);
      const point = a.lerp(b, t);
      assert.ok(
        new Raycaster(point, new Vector3(1, 0, 0), 0, 0.1).intersectObject(body)
          .length > 0,
        "door skin bridges the wheel-arch opening",
      );
    }
  bodyGeometry.dispose();
  material.dispose();
});
test("the apron shrub bed leaves open soil around its central tree and stays clear of the parked van", () => {
  const b = APRON_SHRUB_BED,
    zones = westPavingZones();
  assert.ok(pointInGroundPolygon(...b.tree, APRON_SHRUB_POLYGON));
  for (const z of [20.6, 22, 25.7]) {
    const wall = data.schoolWestFacades.find((p) => p.sourceWallIndex === 71)!,
      a = wall.points[0],
      q = wall.points.find((p) => p[2] !== a[2])!;
    const wallX = a[0] + ((z - a[2]) / (q[2] - a[2])) * (q[0] - a[0]);
    assert.ok(
      Math.abs(apronBedEastEdge(z) - wallX) < 0.012,
      "paved gap remains between bed and surveyed school wall",
    );
  }
  for (let x = b.minX + 0.05; x < b.maxX; x += 0.23)
    for (let z = b.minZ + 0.05; z < b.maxZ; z += 0.23)
      assert.equal(
        zones.some((q) => pointInGroundPolygon(x, z, q.polygon)),
        false,
        "paving fills the shrub bed",
      );
  for (const x of [-D.widthWithMirrors / 2, D.widthWithMirrors / 2])
    for (const z of [-D.length / 2, D.length / 2]) {
      const p = transitPoint(x, 0, z);
      assert.equal(
        pointInGroundPolygon(p[0], p[2], APRON_SHRUB_POLYGON),
        false,
        "shrubs occupy the van footprint",
      );
    }
});

test("lawn geometry follows terrain and is cut away from every path, sandbox and structure", () => {
  const layout = westLandscapeLayout(data),
    g = groundSurfaceGeometry(
      data,
      layout.grass.map((polygon) => ({
        polygon,
        color: "#718051",
        pitch: [1.2, 1.2],
        gap: 0,
      })),
      0.0045,
    );
  const material = new MeshBasicMaterial(),
    mesh = new Mesh(g, material);
  mesh.updateMatrixWorld();
  const position = g.getAttribute("position");
  for (let i = 0; i < position.count; i += 7)
    assert.ok(
      Math.abs(
        position.getY(i) -
          terrainSurfaceHeight(data, position.getX(i), position.getZ(i)) -
          0.0045,
      ) < 0.00001,
    );
  for (let x = -70.13; x < -17; x += 1.17)
    for (let z = -34.17; z < 45; z += 1.13) {
      const ray = new Raycaster(
        new Vector3(x, 50, z),
        new Vector3(0, -1, 0),
        0,
        100,
      );
      assert.equal(
        ray.intersectObject(mesh).length > 0,
        layout.isGrass(x, z),
        `lawn cutout mismatch at ${x},${z}`,
      );
    }
  assert.ok(layout.trees.length >= 12);
  for (const tree of layout.trees) {
    const root = plantedTreePose(data, {
      ...tree,
      id: `west-${tree.id}`,
    }).position;
    assert.ok(layout.isGrass(root[0], root[2]));
    assert.ok(tree.height > 3 && tree.height < 35);
    assert.ok(
      Math.abs(tree.position[0] - (tree.aerialPixel[0] - 1250) * 0.2) < 0.001,
    );
    assert.ok(
      Math.abs(tree.position[2] - (tree.aerialPixel[1] - 1250) * 0.2) < 0.001,
    );
  }
  g.dispose();
  material.dispose();
});

test("rotated paths closely surround both beds without paving through their interiors", () => {
  const zones = westPavingZones();
  for (const bed of WEST_PLANTERS) {
    for (let x = -bed.length / 2; x <= bed.length / 2; x += 0.12)
      for (let z = -bed.width / 2; z <= bed.width / 2; z += 0.12) {
        const p = planterPoint(bed, x, z);
        assert.equal(
          zones.some((q) => pointInGroundPolygon(...p, q.polygon)),
          false,
        );
      }
    for (const side of [-1, 1])
      for (const axis of [0, 1]) {
        const p = planterPoint(
          bed,
          axis === 0 ? side * (bed.length / 2 + 0.4) : 0,
          axis === 1 ? side * (bed.width / 2 + 0.4) : 0,
        );
        assert.ok(
          zones.some(
            (q) =>
              q.gridYaw !== undefined &&
              Math.abs(Math.sin(2 * (q.gridYaw - bed.yaw))) < 1e-8 &&
              pointInGroundPolygon(...p, q.polygon),
          ),
          "missing snug rotated border",
        );
      }
  }
});

test("the Transit retains Ford axle proportions, touches the paving and leaves the entrance route clear", () => {
  const placement = transitPlacement(data),
    zones = westPavingZones();
  assert.ok(Math.abs(placement.rearAxle - placement.frontAxle - 3.3) < 1e-8);
  assert.ok(
    Math.abs(D.frontOverhang + D.wheelbase + D.rearOverhang - D.length) < 1e-8,
  );
  for (const x of [-D.widthWithMirrors / 2, D.widthWithMirrors / 2])
    for (const z of [-D.length / 2, D.length / 2]) {
      const p = transitPoint(x, 0, z);
      assert.ok(
        zones.some((q) => pointInGroundPolygon(p[0], p[2], q.polygon)),
        "van must stay on the apron",
      );
      assert.ok(
        p[2] > 16.3,
        "van must leave the entire entrance arm north of Z 16.3 clear",
      );
    }
  for (const x of [-0.91, 0.91])
    for (const z of [placement.frontAxle, placement.rearAxle]) {
      const p = new Vector3(x, 0, z)
        .applyEuler(new Euler(placement.pitch, 0, placement.roll))
        .applyAxisAngle(new Vector3(0, 1, 0), TRANSIT_PARKING.yaw)
        .add(
          new Vector3(
            TRANSIT_PARKING.center[0],
            placement.base,
            TRANSIT_PARKING.center[1],
          ),
        );
      assert.ok(
        Math.abs(p.y - terrainSurfaceHeight(data, p.x, p.z) - 0.003) < 0.01,
        "wheel contact cannot float or sink",
      );
    }
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute(
      data.buildings.flatMap((b) => b.ground),
      3,
    ),
  );
  const m = new MeshBasicMaterial({ side: DoubleSide }),
    ground = new Mesh(g, m);
  ground.updateMatrixWorld();
  for (const x of [-D.widthWithMirrors / 2, 0, D.widthWithMirrors / 2])
    for (const z of [-D.length / 2, 0, D.length / 2]) {
      const [px, , pz] = transitPoint(x, 0, z);
      assert.equal(
        new Raycaster(
          new Vector3(px, 50, pz),
          new Vector3(0, -1, 0),
          0,
          100,
        ).intersectObject(ground).length,
        0,
        "van footprint overlaps a source building",
      );
    }
  const view = neighborhoodCamera(0, -130, 12.5, 11, false, [
    TRANSIT_PARKING.center[0],
    9.6,
    TRANSIT_PARKING.center[1],
  ]);
  const camera = new PerspectiveCamera(40, 1920 / 1080, 1, 3000);
  camera.position.set(...view.position);
  camera.lookAt(...view.target);
  camera.updateMatrixWorld();
  const wallsGeometry = new BufferGeometry();
  wallsGeometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      data.buildings.flatMap((b) => [...b.walls, ...b.roofs]),
      3,
    ),
  );
  const wallsMesh = new Mesh(wallsGeometry, m);
  wallsMesh.updateMatrixWorld();
  const target = new Vector3(
      TRANSIT_PARKING.center[0],
      placement.base + 1.18,
      TRANSIT_PARKING.center[1],
    ),
    eye = new Vector3(...view.position);
  assert.equal(
    new Raycaster(
      eye,
      target.clone().sub(eye).normalize(),
      0,
      eye.distanceTo(target) - 0.1,
    ).intersectObject(wallsMesh).length,
    0,
    "source gable blocks the van camera",
  );
  wallsGeometry.dispose();
  for (const x of [-D.widthWithMirrors / 2, D.widthWithMirrors / 2])
    for (const z of [-D.length / 2, D.length / 2])
      for (const y of [0, D.height]) {
        const p = new Vector3(
          ...transitPoint(x, y + placement.base, z),
        ).project(camera);
        assert.ok(
          Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.94 && p.z < 1,
          "van cropped in inspection view",
        );
      }
  g.dispose();
  m.dispose();
});

test("the nest swing occupies its marked sand area, runs north-south and clears the removed tree", () => {
  const c = NEST_SWING,
    layout = nestSwingLayout(data),
    landscape = westLandscapeLayout(data);
  assert.equal(
    landscape.trees.some((t) => c.removedTreeIds.includes(t.id)),
    false,
  );
  assert.ok(c.removedOsmTreeIds.includes(7114172540));
  const beam = layout.wood.at(-1)!;
  assert.equal(beam.a[0], beam.b[0]);
  assert.ok(
    Math.abs(beam.b[2] - beam.a[2]) > 3.9,
    "beam must align north-south for east-west travel",
  );
  for (const leg of layout.wood.slice(0, 4)) {
    assert.ok(pointInGroundPolygon(leg.a[0], leg.a[2], NEST_SWING_SANDBOX));
    assert.ok(
      Math.abs(
        leg.a[1] - terrainSurfaceHeight(data, leg.a[0], leg.a[2]) + 0.1,
      ) < 1e-8,
    );
  }
  assert.ok(c.seatHeight - c.bowlSag > 0.3);
  for (const [x, z] of COMPANION_SANDBOX.polygon) {
    assert.equal(
      westPavingZones().some((p) => pointInGroundPolygon(x, z, p.polygon)),
      false,
      "companion sandbox overlaps the existing yard paving",
    );
    assert.equal(
      landscape.isGrass(
        (x + COMPANION_SANDBOX.center[0]) / 2,
        (z + COMPANION_SANDBOX.center[1]) / 2,
      ),
      false,
      "grass must be cut out below sand",
    );
  }
  const grassGap =
    Math.min(...NEST_SWING_SANDBOX.map((p) => p[1])) -
    Math.max(...COMPANION_SANDBOX.polygon.map((p) => p[1]));
  assert.ok(Math.abs(grassGap - 1.5) < 1e-8);
  for (const x of [-27.8, -25.7, -23.6])
    assert.ok(
      landscape.isGrass(x, 38.15),
      "retain grass rather than paving between sandboxes",
    );
  for (const [x, z] of NEST_SWING_SANDBOX) {
    assert.equal(
      landscape.isGrass(
        x * 0.999 + c.center[0] * 0.001,
        z * 0.999 + c.center[1] * 0.001,
      ),
      false,
    );
    assert.equal(
      westPavingZones().some((p) => pointInGroundPolygon(x, z, p.polygon)),
      false,
    );
  }
  for (const view of [
    neighborhoodCamera(0, -100, 43, 74, false, [-29, 8.5, 6.5]),
    neighborhoodCamera(0, -140, 13.5, 10, false, [-25.7, 9.7, 41.4]),
  ]) {
    const camera = new PerspectiveCamera(40, 1920 / 1080, 1, 3000);
    camera.position.set(...view.position);
    camera.lookAt(...view.target);
    camera.updateMatrixWorld();
    const pts = [
      ...layout.wood.flatMap((b) => [b.a, b.b]),
      ...NEST_SWING_SANDBOX.map(
        ([x, z]) =>
          [x, terrainSurfaceHeight(data, x, z) + 0.1, z] as [
            number,
            number,
            number,
          ],
      ),
    ];
    for (const p of pts) {
      const v = new Vector3(...p).project(camera);
      assert.ok(
        Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && v.z < 1,
        "swing cropped",
      );
    }
  }
});
