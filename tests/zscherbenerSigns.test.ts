import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
  terrainSurfaceHeight,
  type NeighborhoodData,
} from "../src/neighborhood/neighborhoodData.ts";
import { zscherbenerSignsLayout } from "../src/neighborhood/zscherbenerSignsLayout.ts";
import { streetSignGeometry } from "../src/neighborhood/streetSignGeometry.ts";
import {
  easternStreetLamps,
  easternStreetPlan,
  streetWalkOffset,
} from "../src/neighborhood/zscherbenerEastStreetLayout.ts";
import { streetLampsLayout } from "../src/neighborhood/zscherbenerStreetLayout.ts";
import { perimeterFenceRoutes } from "../src/neighborhood/perimeterFenceLayout.ts";
type Point = readonly [number, number];
const data: NeighborhoodData = JSON.parse(
  readFileSync("public/neighborhood/halle-oebisfelder/scene.json", "utf8"),
);
const layout = zscherbenerSignsLayout(data),
  plan = easternStreetPlan(data);
const inside = ([x, z]: Point, poly: readonly Point[]) => {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (
      a[1] > z !== b[1] > z &&
      x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]
    )
      odd = !odd;
  }
  return odd;
};

test("signs use actual lamp supports or separate posts, with terrain contact and clear carriageways/buildings", () => {
  const lamps = [...streetLampsLayout(data), ...easternStreetLamps(data)];
  assert.equal(new Set(layout.sites.map((s) => s.id)).size, 12);
  for (const f of [...layout.sites, ...layout.cabinets, ...layout.bins]) {
    const [x, y, z] = f.position;
    const terrain = terrainSurfaceHeight(data, x, z);
    assert.ok(y >= terrain && y <= terrain + streetWalkOffset(x) + 1e-8);
    assert.ok(
      !plan.roads.some((s) => inside([x, z], s.polygon)),
      `not in a carriageway: ${f.center}`,
    );
    for (const b of data.buildings) {
      for (let i = 0; i < b.ground.length; i += 9) {
        const triangle = [0, 3, 6].map(
          (k): Point => [b.ground[i + k], b.ground[i + k + 2]],
        );
        assert.ok(!inside([x, z], triangle), `outside ${b.id}: ${f.center}`);
      }
    }
  }
  for (const s of layout.sites) {
    if (s.mount) {
      assert.equal(s.postHeight, 0, "no duplicate post inside a lamp");
      assert.deepEqual(
        s.position,
        lamps.find((l) => l.id === s.mount)!.position,
      );
    } else
      for (const l of lamps)
        assert.ok(
          Math.hypot(s.center[0] - l.center[0], s.center[1] - l.center[1]) >
            0.6,
        );
  }
  for (const c of layout.cabinets) {
    for (const dx of [-c.width / 2, c.width / 2])
      for (const dz of [-c.depth / 2, c.depth / 2])
        assert.ok(
          !plan.roads.some((s) =>
            inside([c.center[0] + dx, c.center[1] + dz], s.polygon),
          ),
        );
  }
});

test("regulatory faces address the observed approaches and keep gray backs; street names are readable from both sides", () => {
  const find = (id: string) => layout.sites.find((s) => s.id === id)!;
  assert.ok(
    Math.cos(find("tangermuender-yield").plates[0].yaw) < -0.99,
    "yield faces southbound drivers approaching from north",
  );
  assert.ok(
    Math.cos(find("tangermuender-zone").plates[0].yaw) > 0.99,
    "30-zone entrance faces northbound drivers",
  );
  assert.ok(
    Math.sin(find("tangermuender-school-warning").plates[0].yaw) > 0.99,
    "children warning faces westbound approach",
  );
  assert.ok(
    Math.sin(find("schoenebecker-west-priority").plates[0].yaw) < -0.99,
  );
  const plates = layout.sites.flatMap((s) => s.plates);
  assert.equal(plates.length, 18);
  assert.equal(plates.filter((p) => p.kind === "name").length, 7);
  for (const p of plates) {
    assert.equal(Boolean(p.doubleFaced), p.kind === "name");
    if (p.kind !== "name")
      assert.equal(
        p.text,
        undefined,
        "no invented text on an unreadable plate",
      );
  }
  assert.equal(plates.filter((p) => p.kind === "unresolved-back").length, 1);
});

test("posts clear the perimeter fence and concrete bins stay fully off the roadway", () => {
  const routes = perimeterFenceRoutes(data).routes;
  for (const site of layout.sites)
    for (const route of routes) {
      for (let i = 1; i < route.points.length; i++) {
        const a = route.points[i - 1],
          b = route.points[i],
          dx = b[0] - a[0],
          dz = b[1] - a[1];
        const t = Math.max(
          0,
          Math.min(
            1,
            ((site.center[0] - a[0]) * dx + (site.center[1] - a[1]) * dz) /
              (dx * dx + dz * dz),
          ),
        );
        assert.ok(
          Math.hypot(
            site.center[0] - a[0] - t * dx,
            site.center[1] - a[1] - t * dz,
          ) > 0.22,
          `${site.id} clears ${route.id}`,
        );
      }
    }
  for (const bin of layout.bins)
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const point: Point = [
        bin.center[0] + Math.sin(angle) * 0.194,
        bin.center[1] + Math.cos(angle) * 0.194,
      ];
      assert.ok(
        !plan.roads.some((s) => inside(point, s.polygon)),
        `bin extent at ${bin.center}`,
      );
    }
});

test("physical silhouettes have separate front-only UV faces and closed metal backs", () => {
  const material = new MeshBasicMaterial();
  for (const p of layout.sites.flatMap((s) => s.plates)) {
    const g = streetSignGeometry(p.kind, p.width, p.sizeY),
      front = new Mesh(g.face, material),
      body = new Mesh(g.body, material);
    front.updateMatrixWorld();
    body.updateMatrixWorld();
    assert.ok(
      new Raycaster(
        new Vector3(0, 0, 1),
        new Vector3(0, 0, -1),
      ).intersectObject(front).length,
    );
    assert.equal(
      new Raycaster(
        new Vector3(0, 0, -1),
        new Vector3(0, 0, 1),
      ).intersectObject(front).length,
      0,
      "no mirrored printed back",
    );
    assert.ok(
      new Raycaster(
        new Vector3(0, 0, -1),
        new Vector3(0, 0, 1),
      ).intersectObject(body).length,
      "metal back cap",
    );
    const uv = g.face.getAttribute("uv");
    for (let i = 0; i < uv.count; i++)
      for (const n of [uv.getX(i), uv.getY(i)])
        assert.ok(n > -1e-6 && n < 1.000001);
    if (
      ["yield", "children", "priority", "no-stopping", "no-parking"].includes(
        p.kind,
      )
    )
      assert.equal(
        new Raycaster(
          new Vector3(
            p.width * 0.46,
            p.sizeY * (p.kind === "yield" ? -0.46 : 0.46),
            1,
          ),
          new Vector3(0, 0, -1),
        ).intersectObject(front).length,
        0,
        "silhouette has no square corners",
      );
    g.body.dispose();
    g.face.dispose();
  }
  material.dispose();
});

test("return survey adds a distinct north-lane cover, junction X and solid frontage edge without duplicating previous covers", () => {
  assert.equal(plan.covers.length, 7);
  for (let i = 0; i < plan.covers.length; i++)
    for (const b of plan.covers.slice(i + 1))
      assert.ok(
        Math.hypot(
          plan.covers[i].center[0] - b.center[0],
          plan.covers[i].center[1] - b.center[1],
        ) > 1,
      );
  const cross = plan.marks.filter((m) =>
    m.id.startsWith("tangermuender-opposite-cross"),
  );
  assert.equal(cross.length, 2);
  for (const mark of cross)
    for (const point of mark.polygon)
      assert.ok(plan.roads.some((s) => inside(point, s.polygon)));
  assert.ok(plan.marks.some((m) => m.id === "south-frontage-solid-edge"));
  assert.ok(
    !plan.marks.some((m) => m.id.startsWith("edge-128")),
    "replace the old interpretation rather than overprint it",
  );
});
